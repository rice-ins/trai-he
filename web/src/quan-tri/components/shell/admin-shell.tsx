import { getShellNav } from "@/quan-tri/lib/shell-nav";
import { signOut } from "@/app/(quan-tri)/admin/sign-out";
import { ShellFrame } from "./shell-frame";

/** Khung chung cho khu quản trị /admin (menu trái cùng một kiểu, cùng các module) */
export async function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <ShellFrame nav={await getShellNav()} signOut={signOut}>
      {children}
    </ShellFrame>
  );
}
