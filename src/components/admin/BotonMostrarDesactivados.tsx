import Button from '../ui/Button/Button';

interface Props {
  mostrar: boolean;
  onToggle: () => void;
  className?: string;
}

export default function BotonMostrarDesactivados({ mostrar, onToggle, className = '' }: Props) {
  return (
    <Button
      size="sm"
      variant={mostrar ? 'primary' : 'gray'}
      aria-pressed={mostrar}
      onClick={onToggle}
      className={className}
    >
      {mostrar ? 'Ocultar desactivados' : 'Mostrar desactivados'}
    </Button>
  );
}
