"use client";

import DemoLogin from "@/components/admin/auth/DemoLogin";
import LiveLogin from "@/components/admin/auth/LiveLogin";
import { AUTH_LIVE } from "@/lib/adminApi";

export default function AdminLoginPage() {
  return AUTH_LIVE ? <LiveLogin /> : <DemoLogin />;
}
