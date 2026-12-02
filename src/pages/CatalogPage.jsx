import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useShop } from '../context/ShopContext';
import { PageTitle } from '../components/Layout';
import { ProductList } from '../components/ProductList';
import Feedback from '../components/Feedback';
import LoadState from '../components/LoadState';
export default function CatalogPage({ offersOnly = false, showHero = false }) {
  const {
    products,
    categories,
    addToCart,
    catalogLoading,
    catalogError,
    refreshCatalog,
    sessionLoading,
    cartLoading,
  } = useShop();
  useEffect(() => {
    void refreshCatalog?.();
  }, [refreshCatalog]);
  const { nombre } = useParams();
  const [params, setParams] = useSearchParams();
  const text = params.get('buscar') || '';
  const category = nombre || params.get('categoria') || '';
  const available = params.get('stock') || '';
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const visible = products.filter(
    (p) =>
      (!offersOnly || p.descuento > 0) &&
      (!category || p.categoria === category) &&
      (!available || p.stock > 0 === (available === 'disponible')) &&
      `${p.nombre} ${p.descripcion}`
        .toLocaleLowerCase('es')
        .includes(text.trim().toLocaleLowerCase('es')),
  );
  async function add(id) {
    if (busy) return;
    setBusy(true);
    try {
      await addToCart(id);
      setMessage('Producto agregado al carrito.');
      setError('');
    } catch (e) {
      setError(e.message);
      setMessage('');
    } finally {
      setBusy(false);
    }
  }
  function search(key, value) {
    const next = new URLSearchParams(params);
    value ? next.set(key, value) : next.delete(key);
    setParams(next, { replace: true });
  }
  return (
    <>
      {showHero && (
        <section className="vesper-hero" aria-label="Nueva colección">
          <img src="assets/img/sopranos-hoodie-real.png" alt="Polerón The Sopranos Noir" />
          <div className="container hero-copy">
            <p className="eyebrow text-light">DROP 002 / EDICIÓN CULTURA</p>
            <h1>
              Cultura pop.
              <br />
              Fuera del guion.
            </h1>
            <p>Series, cine, música, anime y gaming. Tu próxima prenda tiene una historia.</p>
            <button
              className="btn btn-light"
              onClick={() =>
                document.getElementById('coleccion')?.scrollIntoView({ behavior: 'smooth' })
              }
            >
              Explorar el drop ↘
            </button>
          </div>
          <span className="hero-stamp">VESPER / EST. SANTIAGO</span>
        </section>
      )}
      <section className="container pb-5" id="coleccion">
        <PageTitle
          eyebrow={offersOnly ? 'ÚLTIMAS OPORTUNIDADES' : 'DROP 002'}
          title={offersOnly ? 'Ofertas' : category || 'El catálogo'}
        >
          {offersOnly
            ? 'Una nueva oportunidad para tus favoritos.'
            : 'Piezas para quienes encuentran referencias en todas partes.'}
        </PageTitle>
        <div className="row g-3 align-items-end mb-4">
          <div className="col-md-4">
            <label htmlFor="buscar" className="form-label">
              Buscar
            </label>
            <input
              id="buscar"
              className="form-control"
              type="search"
              placeholder="Nombre o descripción"
              value={text}
              onChange={(e) => search('buscar', e.target.value)}
            />
          </div>
          {!nombre && (
            <div className="col-md-4">
              <label htmlFor="categoria" className="form-label">
                Categoría
              </label>
              <select
                id="categoria"
                className="form-select"
                value={category}
                onChange={(e) => search('categoria', e.target.value)}
              >
                <option value="">Todas</option>
                {categories.map((c) => (
                  <option key={c.id}>{c.nombre}</option>
                ))}
              </select>
            </div>
          )}
          <div className="col-md-2">
            <label htmlFor="stock" className="form-label">
              Disponibilidad
            </label>
            <select
              id="stock"
              className="form-select"
              value={available}
              onChange={(event) => search('stock', event.target.value)}
            >
              <option value="">Todos</option>
              <option value="disponible">Disponibles</option>
              <option value="agotado">Agotados</option>
            </select>
          </div>
          <div className="col-md-2">
            <p className="small mb-2" aria-live="polite">
              {!catalogLoading && !catalogError && `${visible.length} productos`}
            </p>
          </div>
        </div>
        <Feedback message={error} />
        <Feedback
          message={
            message && (
              <>
                {message} <Link to="/carrito">Ver carrito</Link>
              </>
            )
          }
          type="success"
        />
        <LoadState
          loading={catalogLoading}
          error={catalogError}
          retry={refreshCatalog}
          label="Cargando catálogo…"
        />
        {!catalogLoading && !catalogError && (
          <ProductList
            products={visible}
            onAdd={add}
            busy={busy || sessionLoading || cartLoading}
          />
        )}
        {showHero && (
          <video
            className="w-100 mt-4"
            controls
            playsInline
            preload="metadata"
            aria-label="VESPER Ritual 001, Night Signal"
          >
            <source src="assets/video/vesper-loop.mp4" type="video/mp4" />
            Tu navegador no puede reproducir el video.
          </video>
        )}
      </section>
    </>
  );
}
