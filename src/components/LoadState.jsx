import Feedback from './Feedback';

export default function LoadState({ loading, error, retry, label = 'Cargando…' }) {
  if (loading) return <p role="status">{label}</p>;
  if (!error) return null;
  return (
    <>
      <Feedback message={typeof error === 'string' ? error : error.message} />
      {retry && (
        <button className="btn btn-outline-dark mb-3" type="button" onClick={retry}>
          Reintentar
        </button>
      )}
    </>
  );
}
