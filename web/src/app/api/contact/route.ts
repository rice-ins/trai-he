import { forwardForm } from "@/lib/forward-form";
import { contactSchema } from "@/lib/schemas/contact";

/** POST /api/contact — form liên hệ */
export const POST = (req: Request) => forwardForm(req, "contact", contactSchema);
