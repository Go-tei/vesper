import { useCallback, useState } from 'react';
import { useAsyncResource } from '../context/useAsyncResource';
import { starkenService } from '../services/shippingService';
import { formatCLP } from '../services/store';
import Field from './Field';
import LoadState from './LoadState';

const measureLabels = {
  weightKg: 'Peso (kg)',
  lengthCm: 'Largo (cm)',
  widthCm: 'Ancho (cm)',
  heightCm: 'Alto (cm)',
};
const initialMeasures = { weightKg: '', lengthCm: '', widthCm: '', heightCm: '' };
const minMeasure = 0.001;
const maxMeasure = 1000;
const measureDecimals = 3;
const folds = (text) =>
  text
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('es-CL');

export default function StarkenQuotePanel() {
  const [originChoice, setOriginChoice] = useState(null);
  const [destination, setDestination] = useState('');
  const [search, setSearch] = useState('');
  const [branch, setBranch] = useState('');
  const [measures, setMeasures] = useState(initialMeasures);
  const [errors, setErrors] = useState({});
  const [quoteInput, setQuoteInput] = useState(null);

  const cities = useAsyncResource(starkenService.cities);
  const origins = cities.data?.origins || [];
  const destinations = (cities.data?.destinations || []).filter((city) =>
    folds(city.name).includes(folds(search)),
  );
  const santiago = origins.find((city) => folds(city.name) === 'santiago');
  const origin = originChoice ?? (santiago ? String(santiago.code) : '');

  const loadBranches = useCallback(
    (options) => starkenService.branches(Number(destination), options),
    [destination],
  );
  const branches = useAsyncResource(destination ? loadBranches : null);
  const branchList = branches.data || [];
  const selectedBranch = branchList.find((entry) => String(entry.code) === branch);

  const loadQuote = useCallback(
    (options) => starkenService.quote(quoteInput, options),
    [quoteInput],
  );
  const quote = useAsyncResource(quoteInput ? loadQuote : null);

  function changeDestination(value) {
    setDestination(value);
    setBranch('');
    setQuoteInput(null);
  }

  function filterDestinations(value) {
    const selected = cities.data?.destinations.find((city) => String(city.code) === destination);
    if (selected && !folds(selected.name).includes(folds(value))) changeDestination('');
    setSearch(value);
  }

  function askForQuote() {
    if (quote.loading || cities.loading || cities.error) return;

    const validation = {};
    if (!origin) validation.origin = 'Selecciona una localidad de origen.';
    if (!destination) validation.destination = 'Selecciona una localidad de destino.';

    for (const [key, label] of Object.entries(measureLabels)) {
      const value = Number(measures[key]);
      if (
        !Number.isFinite(value) ||
        value < minMeasure ||
        value > maxMeasure ||
        value !== Number(value.toFixed(measureDecimals))
      )
        validation[key] = `${label} debe estar entre 0,001 y 1000 y tener hasta tres decimales.`;
    }

    setErrors(validation);
    if (Object.keys(validation).length) return;

    setQuoteInput({
      originCode: Number(origin),
      destinationCode: Number(destination),
      ...Object.fromEntries(Object.entries(measures).map(([key, value]) => [key, Number(value)])),
    });
  }

  return (
    <section className="border rounded p-3 mb-3" aria-labelledby="starken-title">
      <h3 id="starken-title" className="h5">
        Cotizar con Starken
      </h3>
      <p className="small">
        Esta consulta muestra precios de referencia. Para confirmar la compra, elige despacho a
        domicilio de VESPER o retiro en Santiago en el método de entrega.
      </p>
      <LoadState {...cities} label="Cargando localidades de Starken…" />
      {!cities.loading && !cities.error && cities.data && (
        <>
          <div className="row">
            <div className="col-md-6 mb-3">
              <label className="form-label" htmlFor="starken-origin">
                Localidad de origen
              </label>
              <select
                id="starken-origin"
                className={`form-select${errors.origin ? ' is-invalid' : ''}`}
                value={origin}
                aria-invalid={Boolean(errors.origin)}
                aria-describedby={errors.origin ? 'starken-origin-error' : undefined}
                onChange={(event) => {
                  setOriginChoice(event.target.value);
                  setQuoteInput(null);
                }}
              >
                <option value="">Selecciona una localidad</option>
                {origins.map((city) => (
                  <option value={city.code} key={city.code}>
                    {city.name}
                  </option>
                ))}
              </select>
              {errors.origin && (
                <div id="starken-origin-error" className="invalid-feedback">
                  {errors.origin}
                </div>
              )}
            </div>
            <div className="col-md-6">
              <Field
                label="Buscar localidad de destino"
                name="starken-destination-search"
                type="search"
                value={search}
                onChange={(event) => filterDestinations(event.target.value)}
                autoComplete="off"
              />
              <div className="mb-3">
                <label className="form-label" htmlFor="starken-destination">
                  Localidad de destino
                </label>
                <select
                  id="starken-destination"
                  className={`form-select${errors.destination ? ' is-invalid' : ''}`}
                  value={destination}
                  aria-invalid={Boolean(errors.destination)}
                  aria-describedby={errors.destination ? 'starken-destination-error' : undefined}
                  onChange={(event) => changeDestination(event.target.value)}
                >
                  <option value="">Selecciona una localidad</option>
                  {destinations.map((city) => (
                    <option value={city.code} key={city.code}>
                      {city.name}
                    </option>
                  ))}
                </select>
                {errors.destination && (
                  <div id="starken-destination-error" className="invalid-feedback">
                    {errors.destination}
                  </div>
                )}
                {!destinations.length && (
                  <p className="small mb-0" role="status">
                    No hay localidades que coincidan.
                  </p>
                )}
              </div>
            </div>
          </div>
          {destination && (
            <div className="mb-3">
              <LoadState {...branches} label="Buscando sucursales…" />
              {!branches.loading && !branches.error && !branchList.length && (
                <p className="small mb-1">Starken no devolvió sucursales para esta localidad.</p>
              )}
              {branchList.length > 0 && (
                <>
                  <label className="form-label" htmlFor="starken-branch">
                    Sucursal de referencia (opcional)
                  </label>
                  <select
                    id="starken-branch"
                    className="form-select"
                    value={branch}
                    onChange={(event) => setBranch(event.target.value)}
                  >
                    <option value="">Selecciona una sucursal</option>
                    {branchList.map((entry) => (
                      <option key={entry.code} value={entry.code}>
                        {[entry.name, entry.commune].filter(Boolean).join(' · ')}
                      </option>
                    ))}
                  </select>
                  {selectedBranch && (
                    <p className="small mb-1 mt-2">
                      {[selectedBranch.address, selectedBranch.commune].filter(Boolean).join(', ')}
                    </p>
                  )}
                  <p className="small mb-0 mt-1">
                    Consulta la disponibilidad de la sucursal con Starken.
                  </p>
                </>
              )}
            </div>
          )}
          <p className="small">
            Starken calcula las tarifas por localidad. Una localidad puede agrupar varias comunas.
          </p>
          <fieldset>
            <legend className="h6">Datos del paquete embalado</legend>
            <div className="row">
              {Object.entries(measureLabels).map(([key, label]) => (
                <div className="col-6 col-md-3" key={key}>
                  <Field
                    name={`starken-${key}`}
                    label={label}
                    type="number"
                    inputMode="decimal"
                    min={minMeasure}
                    max={maxMeasure}
                    step={minMeasure}
                    required
                    value={measures[key]}
                    error={errors[key]}
                    onChange={(event) => {
                      setMeasures({ ...measures, [key]: event.target.value });
                      setQuoteInput(null);
                    }}
                  />
                </div>
              ))}
            </div>
          </fieldset>
          <button
            className="btn btn-vesper mb-3"
            type="button"
            onClick={askForQuote}
            disabled={quote.loading}
          >
            {quote.loading ? 'Cotizando…' : 'Cotizar envío'}
          </button>
          <LoadState {...quote} label="Consultando tarifas de Starken…" />
          {quote.data && (
            <div role="status">
              {quote.data.length ? (
                <ul className="list-group mb-3">
                  {quote.data.map((rate, index) => (
                    <li
                      key={`${rate.delivery}-${rate.service}-${index}`}
                      className="list-group-item d-flex flex-wrap justify-content-between gap-2"
                    >
                      <span>
                        <strong>{[rate.service, rate.delivery].filter(Boolean).join(' · ')}</strong>
                        {Number.isInteger(rate.days) && rate.days >= 0 && (
                          <span className="small d-block">
                            Plazo informado: {rate.days} {rate.days === 1 ? 'día' : 'días'}
                          </span>
                        )}
                      </span>
                      <strong>{formatCLP(rate.price)}</strong>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="small">Starken no devolvió tarifas para esta ruta y este paquete.</p>
              )}
            </div>
          )}
        </>
      )}
      <p className="small mb-0">
        <a href="https://www.starken.cl/red-starken" target="_blank" rel="noreferrer">
          Ver el buscador oficial de sucursales de Starken
        </a>
      </p>
    </section>
  );
}
