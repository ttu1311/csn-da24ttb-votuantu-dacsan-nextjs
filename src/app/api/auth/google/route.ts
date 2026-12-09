// POST /api/auth/google { credential }: kiểm tra ID token ở server, trả về { sub, email, name, picture }.
// Không tạo phiên và không lưu gì: tài khoản khách vẫn ở localStorage của trình duyệt (xem loginWithGoogle trong StoreContext).
// Không cần Turnstile. Đăng nhập quản trị không liên quan.
import { NextResponse } from "next/server";
import { verifyGoogleCredential } from "@/lib/googleAuth";

const reply = (status: number, body: object) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
  if (!clientId) return reply(503, { message: "Website chưa cấu hình đăng nhập Google." });

  let credential: unknown;
  try {
    credential = ((await request.json()) as { credential?: unknown }).credential;
  } catch {
    credential = undefined;
  }
  if (typeof credential !== "string" || credential.length > 4096) return reply(400, { message: "Yêu cầu không hợp lệ." });

  const profile = await verifyGoogleCredential(credential, clientId);
  return profile ? reply(200, profile) : reply(401, { message: "Không xác minh được tài khoản Google. Vui lòng thử lại." });
}
