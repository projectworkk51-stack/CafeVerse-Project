"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function CancelButton({ id }: { id: string }) {
  const router = useRouter();
  const [sure, setSure] = useState(false);
  const [error, setError] = useState("");

  async function cancel() {
    if (!sure) return setSure(true);
    const res = await fetch(`/api/reservations/${id}`, { method: "DELETE" });
    if (res.ok) router.refresh();
    else setError((await res.json()).error);
  }

  return (<><button onClick={cancel} className="underline">{sure ? "Confirm cancel" : "Cancel"}</button> {error}</>);
}
