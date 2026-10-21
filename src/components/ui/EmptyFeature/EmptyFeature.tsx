import StatusMessage from '../StatusMessage/StatusMessage';

interface EmptyFeatureProps {
  mensaje: string;
}

export default function EmptyFeature({ mensaje }: EmptyFeatureProps) {
  return (
    <div className="min-h-screen">
      <div className="mx-auto max-w-3xl px-4 py-10 sm:py-14">
        <p className="text-center text-sm font-semibold uppercase tracking-[0.18em] text-primary-dark">Trinity Party</p>
        <h1 className="mt-1 text-center font-display text-3xl font-black text-ink sm:text-4xl">Próximamente</h1>
        <StatusMessage status="empty" message={mensaje} className="py-10" />
      </div>
    </div>
  );
}
