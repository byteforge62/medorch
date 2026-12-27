import { getLiveDataVersion } from "@/server/repositories/live.repository";

export async function readLiveDataVersion() {
  return getLiveDataVersion();
}
