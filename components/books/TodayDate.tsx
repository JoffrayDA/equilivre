"use client";

import { useEffect, useRef } from "react";

/** Champ date prérempli avec la date du jour du téléphone (pas celle du serveur). */
export function TodayDate({ name }: { name: string }) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current && !ref.current.value) ref.current.value = new Date().toLocaleDateString("sv-SE");
  }, []);
  return <input ref={ref} type="date" name={name} />;
}
