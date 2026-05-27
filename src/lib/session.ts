const SECRET = process.env.SESSION_SECRET || "default_super_secret_session_key_32_characters_long";

async function getSigningKey() {
  const enc = new TextEncoder();
  return crypto.subtle.importKey(
    "raw",
    enc.encode(SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

export async function signSession(payload: any): Promise<string> {
  const jsonStr = JSON.stringify({ ...payload, exp: Date.now() + 1000 * 60 * 60 * 24 }); // 24 hours
  const enc = new TextEncoder();
  const data = enc.encode(jsonStr);
  const key = await getSigningKey();
  const signature = await crypto.subtle.sign("HMAC", key, data);
  
  // Use safe base64url encoding
  const base64Payload = Buffer.from(jsonStr).toString("base64url");
  const base64Sig = Buffer.from(signature).toString("base64url");
  
  return `${base64Payload}.${base64Sig}`;
}

export async function verifySession(token: string): Promise<any | null> {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  
  try {
    const [base64Payload, base64Sig] = parts;
    const jsonStr = Buffer.from(base64Payload, "base64url").toString("utf-8");
    const payload = JSON.parse(jsonStr);
    
    // Check expiration
    if (payload.exp && Date.now() > payload.exp) {
      return null;
    }
    
    const key = await getSigningKey();
    const sigBuffer = Buffer.from(base64Sig, "base64url");
    const enc = new TextEncoder();
    const data = enc.encode(jsonStr);
    
    const isValid = await crypto.subtle.verify("HMAC", key, sigBuffer, data);
    return isValid ? payload : null;
  } catch (e) {
    return null;
  }
}
