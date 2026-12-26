import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "@/lib/zod";

const schema = z.object({
  name: z.string().trim().min(1, "Introduceți numele.").max(100),
  email: z.email("Introduceți o adresă de email validă."),
  phone: z.string().max(30).optional(),
  message: z.string().trim().min(10, "Mesajul trebuie să aibă cel puțin 10 caractere.").max(2000),
  consent: z.boolean().refine(Boolean, "Este necesar acordul pentru prelucrarea datelor."),
  website: z.string().optional(),
});
export type ContactValues = z.infer<typeof schema>;
export const resolver = zodResolver(schema);
