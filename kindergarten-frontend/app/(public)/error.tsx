"use client";

export default function Error({ reset }: { reset: () => void }) {
  return (
    <div className="container-page py-24 text-center">
      <h1 className="text-3xl">Ceva nu a mers bine</h1>
      <p className="mt-3 text-muted">Nu am putut încărca pagina. Vă rugăm încercați din nou.</p>
      <button type="button" className="btn-primary mt-6" onClick={reset}>Reîncearcă</button>
    </div>
  );
}
