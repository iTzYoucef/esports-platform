import Shared from "@/components/morph/Shared";

export default function PageHeader({ title, morph, children }: { title: string; morph?: string; children?: React.ReactNode }) {
  return (
    <header className="wrap pb-10 pt-16 lg:pb-14 lg:pt-28">
      <h1 className="display text-[clamp(3rem,8.5vw,8.5rem)] break-words">{morph ? <Shared name={morph}><span className="inline-block">{title}</span></Shared> : title}</h1>
      {children && <div className="mt-6 max-w-2xl text-lg text-zinc-300">{children}</div>}
    </header>
  );
}
