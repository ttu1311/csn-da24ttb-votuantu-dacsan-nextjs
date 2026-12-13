// CHỈ DÙNG Ở SERVER: các lần chuyển khoản đã nhận, lưu ở Upstash Redis (cài qua Vercel Marketplace).
// Mỗi paymentRef là một hash "pay:<ref>", mỗi giao dịch một trường theo id SePay: HSETNX nên SePay gửi lại cũng không
// cộng hai lần. Chỉ lưu mã, số tiền, thời gian, id (không lưu nội dung, số tài khoản, số dư). Tự xóa sau 90 ngày.
// Chạy `npm run dev` mà chưa có Redis: tạm giữ trong bộ nhớ của server (mất khi tắt server).
import { Redis } from "@upstash/redis";
import type { PaymentTransfer } from "@/types";

const TTL_SECONDS = 90 * 24 * 60 * 60;
const key = (ref: string) => `pay:${ref}`;

type PaymentStore = {
  add: (ref: string, transfer: PaymentTransfer) => Promise<void>;
  list: (ref: string) => Promise<PaymentTransfer[]>;
  // Cộng 1 vào bộ đếm `key` (tự xóa sau windowSeconds giây) và trả về số đếm mới: dùng để giới hạn tần suất
  hit: (key: string, windowSeconds: number) => Promise<number>;
};

// Vercel Marketplace tạo KV_REST_API_*; tạo Redis trực tiếp ở Upstash thì tên là UPSTASH_REDIS_REST_*
function redisStore(): PaymentStore | null {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  const redis = new Redis({ url, token });
  return {
    async add(ref, transfer) {
      await redis.multi().hsetnx(key(ref), String(transfer.id), transfer).expire(key(ref), TTL_SECONDS).exec();
    },
    async list(ref) {
      return Object.values((await redis.hgetall<Record<string, PaymentTransfer>>(key(ref))) ?? {});
    },
    async hit(counter, windowSeconds) {
      const [count] = (await redis.multi().incr(counter).expire(counter, windowSeconds).exec()) as [number, number];
      return count;
    },
  };
}

// globalThis: Next.js dev nạp lại module khi sửa code, dữ liệu thử vẫn còn
const memory = ((globalThis as { paymentMemory?: Map<string, Map<number, PaymentTransfer>> }).paymentMemory ??= new Map());
const memoryHits = ((globalThis as { paymentMemoryHits?: Map<string, { count: number; until: number }> }).paymentMemoryHits ??= new Map());

const memoryStore: PaymentStore = {
  async add(ref, transfer) {
    const list = memory.get(ref) ?? new Map<number, PaymentTransfer>();
    if (!list.has(transfer.id)) list.set(transfer.id, transfer);
    memory.set(ref, list);
  },
  async list(ref) {
    return Array.from(memory.get(ref)?.values() ?? []);
  },
  async hit(counter, windowSeconds) {
    const now = Date.now();
    const current = memoryHits.get(counter);
    const entry = current && current.until > now ? current : { count: 0, until: now + windowSeconds * 1000 };
    entry.count += 1;
    memoryHits.set(counter, entry);
    return entry.count;
  },
};

// null = bản production chưa cấu hình Redis
export function paymentStore(): PaymentStore | null {
  return redisStore() ?? (process.env.NODE_ENV === "production" ? null : memoryStore);
}
