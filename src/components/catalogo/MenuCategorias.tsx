import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronDown, X } from 'lucide-react';
import { useCategorias } from '../../hooks/useCatalogo';
import type { Categoria } from '../../types/catalogo.types';
import Card from '../ui/Card/Card';

interface NodoCategoriaProps {
  categoria: Categoria;
  slug?: string;
  abiertas: Record<number, boolean>;
  toggle: (id: number) => void;
  nivel: number;
}

function NodoCategoria({ categoria, slug, abiertas, toggle, nivel }: NodoCategoriaProps) {
  const esRaiz = nivel === 0;
  const tieneSub = !!categoria.subcategorias?.length;
  const estaAbierta = !!abiertas[categoria.idCategoria];
  const esActiva = categoria.slug === slug;

  return (
    <div className={esRaiz ? 'border-b border-glass/35 last:border-b-0' : ''}>
      <div className="flex items-center justify-between">
        <Link
          to={`/categoria/${categoria.slug}`}
          className={`flex-1 block py-2 pr-2 text-sm max-md:flex max-md:min-h-11 max-md:items-center transition-all duration-200 rounded-lg ${
            esRaiz ? 'px-3 font-semibold' : 'pl-2'
          } ${
            esActiva
              ? 'bg-glass/60 text-primary-dark'
              : esRaiz
                ? 'text-primary-dark/90 hover:bg-glass/35 hover:text-primary-dark'
                : 'text-primary-dark/80 hover:bg-glass/25 hover:text-primary-dark'
          }`}
        >
          {!esRaiz && <span aria-hidden="true" className="mr-1 text-primary-dark/60">—</span>}
          {categoria.nombre}
        </Link>

        {tieneSub && (
          <button
            type="button"
            onClick={() => toggle(categoria.idCategoria)}
            className="flex h-10 w-10 items-center justify-center rounded-full p-2 max-md:h-11 max-md:w-11 text-muted-strong transition-all duration-200 hover:bg-glass/35 hover:text-primary-dark focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            aria-label="Expandir subcategorías"
          >
            <ChevronDown
              size={esRaiz ? 16 : 14}
              className={`transition-transform duration-200 ${estaAbierta ? 'rotate-180' : ''}`}
            />
          </button>
        )}
      </div>

      {tieneSub && (
        <div
          className={`overflow-hidden transition-all duration-300 ease-in-out ${
            estaAbierta ? 'max-h-[60rem] opacity-100' : 'max-h-0 opacity-0'
          }`}
        >
          <div className="py-1 pl-4 space-y-1">
            {categoria.subcategorias.map((sub) => (
              <NodoCategoria
                key={sub.idCategoria}
                categoria={sub}
                slug={slug}
                abiertas={abiertas}
                toggle={toggle}
                nivel={nivel + 1}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function MenuCategorias() {
  const { data: categorias, isLoading } = useCategorias();
  const { slug } = useParams<{ slug: string }>();
  const [abiertas, setAbiertas] = useState<Record<number, boolean>>({});

  const toggle = (id: number) => {
    setAbiertas((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  if (isLoading) return <p className="p-4 text-sm text-muted-strong">Cargando menú...</p>;

  return (
    <Card as="nav" variant="subtle" padding="md" className="w-full space-y-2 lg:max-w-xs">
      <div className="flex items-center justify-between px-3 mb-2">
        <h2 className="text-xs font-bold tracking-wider text-muted-strong uppercase">
          Categorías
        </h2>

        {slug && (
          <Link
            to="/catalogo"
            className="flex items-center gap-1 text-xs font-semibold text-primary-dark hover:text-primary-dark transition-colors max-md:min-h-11 max-md:px-2"
          >
            <X size={12} />
            Quitar filtro
          </Link>
        )}
      </div>

      {categorias?.map((categoria) => (
        <NodoCategoria
          key={categoria.idCategoria}
          categoria={categoria}
          slug={slug}
          abiertas={abiertas}
          toggle={toggle}
          nivel={0}
        />
      ))}
    </Card>
  );
}
