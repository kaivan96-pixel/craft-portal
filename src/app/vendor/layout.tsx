import { requireVendor } from "@/lib/auth";
import { TopBar } from "@/components/TopBar";

export default async function VendorLayout({ children }: { children: React.ReactNode }) {
  const me = await requireVendor();
  return (
    <>
      <TopBar who={me.vendorName} role="Vendor" links={[{ href: "/vendor", label: "My purchase orders" }]} />
      {children}
    </>
  );
}
