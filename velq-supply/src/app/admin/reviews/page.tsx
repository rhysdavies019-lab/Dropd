import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { AdminTitle, Badge, Card, Flash, Input, Select, Submit, Textarea, type SP } from "@/components/admin/ui";
import { deleteReviewAction, saveReviewAction } from "../misc-actions";

export default async function ReviewsAdmin({ searchParams }: { searchParams: SP }) {
  await requireAdmin();
  const sp = await searchParams;
  const reviews = await prisma.review.findMany({ orderBy: { createdAt: "desc" } });
  return (
    <>
      <AdminTitle title="Reviews" />
      <Flash sp={sp} />
      <p className="mb-4 text-[14px] text-smoke">Real reviews only, copied word for word from your eBay or Vinted profile. Only published reviews show on the homepage. Never invent stars or testimonials.</p>
      <Card title="ADD A REVIEW">
        <form action={saveReviewAction} className="grid gap-4 sm:grid-cols-2">
          <Select label="Platform" name="platform" options={["eBay", "Vinted"]} />
          <Input label="Reviewer (as shown on the platform)" name="author" required />
          <Textarea label="Review text" name="body" required rows={3} wrapClass="sm:col-span-2" />
          <Input label="Link to the review / profile" name="url" type="url" wrapClass="sm:col-span-2" />
          <label className="check"><input type="checkbox" name="published" /> <span>Publish on the site</span></label>
          <div className="sm:col-span-2"><Submit>Add review</Submit></div>
        </form>
      </Card>
      {reviews.map((r) => (
        <Card key={r.id}>
          <form action={saveReviewAction} className="grid gap-4 sm:grid-cols-2">
            <input type="hidden" name="id" value={r.id} />
            <div className="sm:col-span-2">{r.published ? <Badge tone="gold">Published</Badge> : <Badge tone="line">Hidden</Badge>}</div>
            <Select label="Platform" name="platform" defaultValue={r.platform} options={["eBay", "Vinted"]} />
            <Input label="Reviewer" name="author" required defaultValue={r.author} />
            <Textarea label="Review text" name="body" required rows={3} defaultValue={r.body} wrapClass="sm:col-span-2" />
            <Input label="Link" name="url" type="url" defaultValue={r.url ?? ""} wrapClass="sm:col-span-2" />
            <label className="check"><input type="checkbox" name="published" defaultChecked={r.published} /> <span>Published</span></label>
            <div className="flex gap-2 sm:col-span-2">
              <Submit>Save</Submit>
              <Submit variant="danger" formAction={deleteReviewAction.bind(null, r.id)}>Delete</Submit>
            </div>
          </form>
        </Card>
      ))}
    </>
  );
}
