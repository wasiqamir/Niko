import { createHash, createHmac } from "node:crypto";

const STORAGE_MESSAGE =
  "LiveKit Cloud needs an S3 bucket before it can record. Add the recording bucket keys in .env and restart.";

export function recordingStorageMessage() {
  return STORAGE_MESSAGE;
}

export function recordingBucket() {
  const accessKey = process.env.RECORDING_S3_ACCESS_KEY?.trim() ?? "";
  const secret = process.env.RECORDING_S3_SECRET?.trim() ?? "";
  const bucket = process.env.RECORDING_S3_BUCKET?.trim() ?? "";
  const endpoint = process.env.RECORDING_S3_ENDPOINT?.trim() ?? "";
  const region = process.env.RECORDING_S3_REGION?.trim() || (endpoint ? "auto" : "us-east-1");
  if (!accessKey || !secret || !bucket) return null;
  return { accessKey, secret, bucket, endpoint, region };
}

export function recordingObjectKey(filename?: string, location?: string) {
  const name = filename?.trim();
  if (name && !/^https?:/i.test(name) && !name.startsWith("s3://")) return name.replace(/^\/+/, "");
  if (location?.startsWith("s3://")) {
    const rest = location.slice("s3://".length);
    const slash = rest.indexOf("/");
    return slash >= 0 ? rest.slice(slash + 1) : null;
  }
  if (location?.startsWith("http")) {
    try {
      const url = new URL(location);
      let path = decodeURIComponent(url.pathname.replace(/^\/+/, ""));
      const bucket = process.env.RECORDING_S3_BUCKET?.trim();
      if (bucket && path.startsWith(`${bucket}/`)) path = path.slice(bucket.length + 1);
      return path || null;
    } catch {
      return null;
    }
  }
  return null;
}

function rfc3986(value: string) {
  return encodeURIComponent(value).replace(/[!'()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`);
}

export function presignRecordingGet(key: string, expiresSeconds = 60 * 60) {
  const bucket = recordingBucket();
  if (!bucket) return null;
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);
  const scope = `${dateStamp}/${bucket.region}/s3/aws4_request`;
  const encodedKey = key.split("/").map(rfc3986).join("/");
  let host = "";
  let canonicalUri = "";
  if (bucket.endpoint) {
    const endpoint = new URL(bucket.endpoint);
    host = endpoint.host;
    canonicalUri = `/${rfc3986(bucket.bucket)}/${encodedKey}`;
  } else {
    host = `${bucket.bucket}.s3.${bucket.region}.amazonaws.com`;
    canonicalUri = `/${encodedKey}`;
  }
  const query: Array<[string, string]> = [
    ["X-Amz-Algorithm", "AWS4-HMAC-SHA256"],
    ["X-Amz-Credential", `${bucket.accessKey}/${scope}`],
    ["X-Amz-Date", amzDate],
    ["X-Amz-Expires", String(expiresSeconds)],
    ["X-Amz-SignedHeaders", "host"],
  ];
  const canonicalQuery = query
    .sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0))
    .map(([name, value]) => `${rfc3986(name)}=${rfc3986(value)}`)
    .join("&");
  const canonicalRequest = ["GET", canonicalUri, canonicalQuery, `host:${host}\n`, "host", "UNSIGNED-PAYLOAD"].join("\n");
  const stringToSign = ["AWS4-HMAC-SHA256", amzDate, scope, createHash("sha256").update(canonicalRequest).digest("hex")].join("\n");
  const dateKey = createHmac("sha256", `AWS4${bucket.secret}`).update(dateStamp).digest();
  const regionKey = createHmac("sha256", dateKey).update(bucket.region).digest();
  const serviceKey = createHmac("sha256", regionKey).update("s3").digest();
  const signingKey = createHmac("sha256", serviceKey).update("aws4_request").digest();
  const signature = createHmac("sha256", signingKey).update(stringToSign).digest("hex");
  return `https://${host}${canonicalUri}?${canonicalQuery}&X-Amz-Signature=${signature}`;
}
