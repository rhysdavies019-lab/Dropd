import { requireAdmin } from "@/lib/auth";
import { AdminTitle, Card, Flash, type SP } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/ProductForm";
import { createProductAction } from "../actions";

export default async function NewProduct({ searchParams }: { searchParams: SP }) {
  await requireAdmin();
  const sp = await searchParams;
  return (
    <>
      <AdminTitle title="Add product" back={{ href: "/admin/products", label: "Stock" }} />
      <Flash sp={sp} />
      <Card><ProductForm action={createProductAction} /></Card>
    </>
  );
}
