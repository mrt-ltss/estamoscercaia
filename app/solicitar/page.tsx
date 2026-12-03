import { redirect } from "next/navigation";

// Por ahora el pedido se hace desde el chat
export default function Solicitar() {
  redirect("/chat");
}
