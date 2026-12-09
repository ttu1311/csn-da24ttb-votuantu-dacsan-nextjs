// CHỈ DÙNG Ở SERVER: kiểm tra ID token của "Đăng nhập với Google".
// verifyIdToken (thư viện Google khuyên dùng) kiểm tra chữ ký bằng khóa công khai của Google, aud, iss và hạn;
// thêm email_verified ở đây. `sub` là mã định danh ổn định của tài khoản Google.
// https://developers.google.com/identity/gsi/web/guides/verify-google-id-token
import { OAuth2Client } from "google-auth-library";
import type { GoogleProfile } from "@/types";

const client = new OAuth2Client(); // giữ khóa công khai của Google trong bộ nhớ giữa các lần gọi

// null = token không dùng được
export async function verifyGoogleCredential(credential: string, clientId: string): Promise<GoogleProfile | null> {
  try {
    const ticket = await client.verifyIdToken({ idToken: credential, audience: clientId });
    const payload = ticket.getPayload();
    if (!payload?.sub || !payload.email || payload.email_verified !== true) return null;
    return { sub: payload.sub, email: payload.email, name: payload.name?.trim() || payload.email, picture: payload.picture ?? "" };
  } catch {
    return null;
  }
}
