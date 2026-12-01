import Link from "next/link";
import type { Prisma, ProductStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { AdminTitle, Badge, Card, Flash, one, SearchBar, Select, StatusBadge, Table, type SP } from "@/components/admin/ui";
import { gbp } from "@/lib/format";

export default async function ProductsAdmin({ searchParams }: { searchParams: SP }) {
  await requireAdmin();
  const sp = await searchParams;
  const status = one(sp.status);
  const q = one(sp.q);
  const where: Prisma.ProductWhereInput = {
    ...(status ? { status: status as ProductStatus } : {}),
    ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { brand: { contains: q, mode: "insensitive" } }, { slug: { contains: q, mode: "insensitive" } }] } : {}),
  };
  const products = await prisma.product.findMany({ where, orderBy: { createdAt: "desc" }, include: { variants: true } });
  return (
    <>
      <AdminTitle title="Stock">
        <Link href="/admin/products/new" className="btn min-h-[42px] px-4 text-[12px]">Add product</Link>
      </AdminTitle>
      <Flash sp={sp} />
      <Card>
        <SearchBar action="/admin/products" params={{ q }} placeholder="Search name, brand, slug">
          <Select label="Status" name="status" defaultValue={status} options={[["", "All"], "DRAFT", "LIVE", "SOLD", "ARCHIVED"]} wrapClass="w-40" />
        </SearchBar>
        <Table head={["Product", "Status", "Price", "Stock by size", ""]} empty="No products match.">
          {products.map((p) => (
            <tr key={p.id}>
              <td>
                <Link href={`/admin/products/${p.id}`} className="font-semibold underline">{p.name}</Link>
                <p className="text-[12px] text-muted">{p.brand}{p.collab ? ` x ${p.collab}` : ""}</p>
              </td>
              <td className="space-x-1"><StatusBadge status={p.status} />{!p.quantityConfirmed && <Badge tone="gold">Unconfirmed</Badge>}</td>
              <td className="whitespace-nowrap">{gbp(p.pricePence)}</td>
              <td className="text-[12px]">{p.variants.length ? p.variants.sort((a, b) => a.sortOrder - b.sortOrder).map((v) => `${v.size}: ${v.stock}`).join(" · ") : "No sizes"}</td>
              <td><Link href={`/admin/products/${p.id}`} className="underline">Edit</Link></td>
            </tr>
          ))}
        </Table>
      </Card>
    </>
  );
}
