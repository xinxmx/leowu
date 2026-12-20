import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { shrinkImage } from "./shrink-media.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ARCHIVE_PATH = path.join(ROOT, "data", "archive.json");
const MEDIA_DIR = path.join(ROOT, "data", "media");
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const WEIBO_ACCOUNTS = [
  { uid: "2142058927", accountKind: "self", accountName: "吴磊LEO", brand: "" },
  { uid: "6019229199", accountKind: "studio", accountName: "吴磊工作室", brand: "" },
  { uid: "7407799505", accountKind: "dog", accountName: "我太北了1014", brand: "" },
];

function nowIso() {
  return new Date().toISOString();
}

function readArchive() {
  return JSON.parse(fs.readFileSync(ARCHIVE_PATH, "utf8"));
}

function writeArchive(archive) {
  fs.writeFileSync(ARCHIVE_PATH, JSON.stringify(archive));
}

async function fetchText(url, headers = {}) {
  const res = await fetch(url, {
    headers: { "user-agent": UA, accept: "*/*", ...headers },
    redirect: "follow",
    signal: AbortSignal.timeout(20000),
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`${url} -> ${res.status}`);
  }
  return text;
}

function decodeXml(value) {
  return String(value || "")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .trim();
}

function parseRssItems(xml) {
  const items = [];
  const blocks = xml.match(/<item[\s\S]*?<\/item>/gi) || [];
  for (const block of blocks) {
    const title = decodeXml((block.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1]);
    const link = decodeXml((block.match(/<link[^>]*>([\s\S]*?)<\/link>/i) || [])[1]);
    const description = decodeXml(
      (block.match(/<description[^>]*>([\s\S]*?)<\/description>/i) || [])[1]
    ).replace(/<[^>]+>/g, " ");
    const pubDate = decodeXml((block.match(/<pubDate[^>]*>([\s\S]*?)<\/pubDate>/i) || [])[1]);
    const source = decodeXml((block.match(/<source[^>]*>([\s\S]*?)<\/source>/i) || [])[1]);
    if (title && link) items.push({ title, link, description, pubDate, source });
  }
  return items;
}

function isRelevantNews(title, snippet) {
  const text = `${title} ${snippet}`;
  if (!/吴磊|Wu Lei|Leo Wu|呉磊|우레이/i.test(text)) return false;
  if (/电气|董事长吴磊|上海电气|创新创业训练计划|馆长吴磊|纪律审查|监察调查/.test(text)) return false;
  if (/床照|私密照|不雅照/.test(text)) return false;
  return true;
}

function toIsoDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? nowIso() : date.toISOString();
}

function newsKey(item) {
  return String(item.url || item.title || "")
    .replace(/[?#].*$/, "")
    .toLowerCase();
}

function socialKey(item) {
  const url = String(item.url || "");
  const weibo = url.match(/(?:detail|status)\/(\d+)/) || url.match(/\/(\d{10,})$/);
  if (weibo) return `weibo:${weibo[1]}`;
  const bili = url.match(/BV[\w]+/i);
  if (bili) return `bilibili:${bili[0]}`;
  const douyin = url.match(/(?:video|note)\/(\d+)/);
  if (douyin) return `douyin:${douyin[1]}`;
  return `${item.platform || ""}:${url || item.text || ""}`.toLowerCase();
}

function nextId(items) {
  return items.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;
}

function sourceFromTitle(title, fallback) {
  const parts = String(title).split(" - ");
  if (parts.length > 1) return parts[parts.length - 1].trim();
  return fallback || "news";
}

function regionOf(title, source) {
  return /[A-Za-z]{4,}/.test(`${title} ${source}`) && !/[\u4e00-\u9fff]/.test(title)
    ? "international"
    : "domestic";
}

function parseRelativeTime(label) {
  const text = String(label || "").trim();
  const now = Date.now();
  if (!text || text === "刚刚") return new Date(now).toISOString();
  const relative = text.match(/(\d+)\s*(分钟|小时|天)前/);
  if (relative) {
    const amount = Number(relative[1]);
    const unit = relative[2] === "分钟" ? 60000 : relative[2] === "小时" ? 3600000 : 86400000;
    return new Date(now - amount * unit).toISOString();
  }
  return toIsoDate(text);
}

async function collectSoNews() {
  const html = await fetchText("https://news.so.com/ns?q=%E5%90%B4%E7%A3%8A&src=news&tn=news&rank=pdate", {
    accept: "text/html,application/xhtml+xml",
  });
  const items = [];
  const re =
    /<a hidefocus="true" href="([^"]+)"[^>]*title="([^"]+)"[\s\S]*?<p class="g-ellipsis3 summary">([\s\S]*?)<\/p>[\s\S]*?<cite class="sitename">([^<]*)<\/cite>[\s\S]*?<span class="g-linkinfo-txt g-c-gray time">([^<]*)<\/span>/g;
  let match;
  while ((match = re.exec(html))) {
    items.push({
      title: decodeXml(match[2]),
      link: match[1],
      description: decodeXml(match[3]).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(),
      pubDate: parseRelativeTime(match[5]),
      source: decodeXml(match[4]) || "news.so.com",
    });
  }
  if (!items.length) throw new Error("360资讯没有解析到结果");
  return items;
}

function dropSocialNews(latest, socialPosts) {
  const socialUrls = new Set((socialPosts || []).map((post) => newsKey({ url: post.url })));
  return (latest || []).filter((item) => item.source !== "微博" && !socialUrls.has(newsKey(item)));
}

async function collectNews() {
  const feeds = [
    {
      url: "https://news.google.com/rss/search?q=%E5%90%B4%E7%A3%8A+when:14d&hl=zh-CN&gl=CN&ceid=CN:zh-Hans",
    },
    {
      url: "https://news.google.com/rss/search?q=Wu%20Lei%20actor%20when:14d&hl=en-US&gl=US&ceid=US:en",
    },
    {
      url: "https://www.bing.com/news/search?q=%E5%90%B4%E7%A3%8A&format=rss",
      headers: { accept: "application/rss+xml, application/xml, text/xml" },
    },
  ];
  const collected = [];
  const errors = [];
  try {
    collected.push(...(await collectSoNews()));
  } catch (error) {
    errors.push(`360: ${error.message}`);
  }
  for (const feed of feeds) {
    try {
      const xml = await fetchText(feed.url, feed.headers || {});
      const items = parseRssItems(xml);
      if (!items.length) throw new Error("没有解析到 RSS 条目");
      collected.push(...items);
    } catch (error) {
      errors.push(`${feed.url}: ${error.message}`);
    }
  }
  return { items: collected, errors };
}

async function weiboCookie() {
  const body = "cb=visitor_gray_callback&tid=&from=weibo";
  const res = await fetch("https://visitor.passport.weibo.cn/visitor/genvisitor2", {
    method: "POST",
    headers: {
      "user-agent": UA,
      "content-type": "application/x-www-form-urlencoded",
      referer: "https://passport.weibo.com/visitor/visitor",
    },
    body,
  });
  const text = await res.text();
  const sub = (text.match(/"sub":"([^"]+)"/) || [])[1];
  const subp = (text.match(/"subp":"([^"]+)"/) || [])[1];
  if (!sub) throw new Error("微博访客凭证获取失败");
  return subp ? `SUB=${sub}; SUBP=${subp}` : `SUB=${sub}`;
}

function stripHtml(html) {
  return String(html || "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .trim();
}

function weiboMediaType(mblog) {
  if (mblog?.page_info?.type === "video" || mblog?.page_info?.object_type === "video") return "video";
  if (Array.isArray(mblog?.pics) && mblog.pics.length) return "image";
  return "text";
}

async function collectWeibo(cookie) {
  const posts = [];
  for (const account of WEIBO_ACCOUNTS) {
    const url = `https://m.weibo.cn/api/container/getIndex?type=uid&value=${account.uid}&containerid=107603${account.uid}`;
    const text = await fetchText(url, {
      accept: "application/json, text/plain, */*",
      cookie,
      referer: `https://m.weibo.cn/u/${account.uid}`,
      "x-requested-with": "XMLHttpRequest",
      "mweibo-pwa": "1",
    });
    const data = JSON.parse(text);
    if (data.ok === -100) throw new Error("微博接口要求登录");
    const cards = data?.data?.cards || [];
    for (const card of cards) {
      const mblog = card.mblog;
      if (!mblog?.id) continue;
      posts.push({
        accountKind: account.accountKind,
        accountName: account.accountName,
        brand: account.brand,
        embedUrl: "",
        imageUrl: mblog.original_pic || mblog.thumbnail_pic || "",
        mediaType: weiboMediaType(mblog),
        platform: "weibo",
        publishedAt: toIsoDate(mblog.created_at),
        text: stripHtml(mblog.text_raw || mblog.text),
        url: `https://m.weibo.cn/detail/${mblog.id}`,
      });
    }
  }
  return posts;
}

async function collectBilibili() {
  const url =
    "https://api.bilibili.com/x/space/arc/search?mid=3747563607953238&ps=20&pn=1&order=pubdate";
  const text = await fetchText(url, {
    accept: "application/json, text/plain, */*",
    referer: "https://space.bilibili.com/3747563607953238/video",
    origin: "https://space.bilibili.com",
  });
  const data = JSON.parse(text);
  if (data.code !== 0) throw new Error(data.message || `B站接口 ${data.code}`);
  const vlist = data?.data?.list?.vlist || [];
  return vlist.map((video) => ({
    accountKind: "self",
    accountName: "吴磊LEO",
    brand: "",
    embedUrl: `https://player.bilibili.com/player.html?bvid=${video.bvid}&page=1&danmaku=0`,
    imageUrl: video.pic || "",
    mediaType: "video",
    platform: "bilibili",
    publishedAt: new Date((video.created || 0) * 1000).toISOString(),
    text: video.title || "",
    url: `https://www.bilibili.com/video/${video.bvid}/`,
  }));
}

function mergeNews(existing, incoming) {
  const merged = [];
  const seen = new Set();
  let id = nextId(existing);
  for (const item of incoming) {
    if (!isRelevantNews(item.title, item.description)) continue;
    const source = item.source || sourceFromTitle(item.title, "");
    const mapped = {
      id: id++,
      publishedAt: toIsoDate(item.pubDate),
      region: regionOf(item.title, source),
      snippet: String(item.description || item.title).slice(0, 280),
      source,
      title: item.title.replace(/\s+-\s+[^-]+$/, ""),
      url: item.link,
    };
    const key = newsKey(mapped);
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(mapped);
  }
  for (const item of existing) {
    const key = newsKey(item);
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(item);
  }
  merged.sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
  return merged.slice(0, 80);
}

function mergeSocial(existing, incoming) {
  const merged = [];
  const seen = new Set();
  let id = nextId(existing);
  for (const item of incoming) {
    const key = socialKey(item);
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push({ ...item, id: id++ });
  }
  for (const item of existing) {
    const key = socialKey(item);
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(item);
  }
  merged.sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
  return merged.slice(0, 120);
}

function mediaName(url) {
  const clean = String(url).split("?")[0];
  const ext = (clean.match(/\.(jpe?g|png|webp|gif)$/i) || [])[1] || "jpg";
  const hash = crypto.createHash("sha1").update(clean).digest("hex").slice(0, 16);
  return `${hash}.${ext.toLowerCase().replace("jpeg", "jpg")}`;
}

async function downloadImage(url) {
  const res = await fetch(url, {
    headers: {
      "user-agent": UA,
      accept: "image/avif,image/webp,image/*,*/*;q=0.8",
      referer: /sinaimg|weibo/.test(url) ? "https://weibo.com/" : "https://www.bilibili.com/",
    },
    redirect: "follow",
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`${url} -> ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 800) throw new Error("image too small");
  return buf;
}

async function localizeImages(posts) {
  fs.mkdirSync(MEDIA_DIR, { recursive: true });
  let saved = 0;
  for (const post of posts) {
    const url = String(post.imageUrl || "");
    if (!/^https?:\/\//i.test(url)) continue;
    if (post.accountKind === "brand") continue;
    const name = mediaName(url);
    const dest = path.join(MEDIA_DIR, name);
    try {
      if (!fs.existsSync(dest)) {
        const ext = path.extname(name).slice(1);
        fs.writeFileSync(dest, await shrinkImage(await downloadImage(url), ext));
        saved += 1;
      }
      post.imageUrl = `./data/media/${name}`;
    } catch (error) {
      console.error(`image skip ${url}: ${error.message}`);
    }
  }
  return saved;
}

function statusBlock(prev, { ok, error, key }) {
  const attemptedAt = nowIso();
  return {
    asOf: ok ? attemptedAt : prev?.asOf || attemptedAt,
    attemptedAt,
    error: error || null,
    items: {},
    key,
    late: false,
    running: false,
    runningUntil: null,
  };
}

async function main() {
  const archive = readArchive();
  const newsResult = await collectNews();
  const newsOk = newsResult.items.some((item) => isRelevantNews(item.title, item.description));
  if (newsOk) archive.latest = mergeNews(archive.latest || [], newsResult.items);
  archive.status = statusBlock(archive.status, {
    ok: newsOk,
    error: newsOk ? null : newsResult.errors.join("；") || "新闻源没有返回可用结果",
    key: "latest-updates",
  });

  const socialIncoming = [];
  const socialErrors = [];
  try {
    const cookie = await weiboCookie();
    socialIncoming.push(...(await collectWeibo(cookie)));
  } catch (error) {
    socialErrors.push(`微博: ${error.message}`);
  }
  try {
    socialIncoming.push(...(await collectBilibili()));
  } catch (error) {
    socialErrors.push(`B站: ${error.message}`);
  }

  const socialOk = socialIncoming.length > 0;
  if (socialOk) archive.socialPosts = mergeSocial(archive.socialPosts || [], socialIncoming);
  archive.latest = dropSocialNews(archive.latest, archive.socialPosts);
  const imagesSaved = await localizeImages(archive.socialPosts || []);
  archive.socialStatus = statusBlock(archive.socialStatus, {
    ok: socialOk,
    error: socialOk
      ? null
      : `社交动态暂未抓到新内容：${socialErrors.join("；") || "未知原因"}。页面继续显示上次数据。`,
    key: "social-posts",
  });

  writeArchive(archive);
  console.log(
    JSON.stringify(
      {
        newsOk,
        newsCount: archive.latest.length,
        socialOk,
        socialCount: archive.socialPosts.length,
        socialErrors,
        imagesSaved,
        newsErrors: newsResult.errors,
      },
      null,
      2
    )
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
