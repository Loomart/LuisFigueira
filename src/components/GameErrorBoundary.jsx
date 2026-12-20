import { Component } from 'react';
import { useTranslation } from 'react-i18next';

// Si un juego falla al cargar o al dibujarse, sin esto React desmonta TODA la página y se queda
// la pantalla vacía (negra con el tema oscuro). Con esto solo se ve un aviso dentro de la ventana
// del juego, con el texto del error (para poder contarlo con el botón de la mariquita) y dos salidas.

// Fallo al descargar el trozo del juego (p. ej. la pestaña llevaba abierta desde antes de un despliegue).
const isChunkError = (error) =>
  /dynamically imported module|Importing a module script failed|error loading dynamically|Failed to fetch/i
    .test(String(error?.message || error));

const Fallback = ({ error, onRetry, onClose }) => {
  const { t } = useTranslation();
  const chunk = isChunkError(error);
  return (
    <div className="game-crashed" role="alert">
      <p className="game-crashed-emoji" aria-hidden="true">🙈</p>
      <p><strong>{t('games.crashed.title')}</strong></p>
      <p>{t(chunk ? 'games.crashed.reloadText' : 'games.crashed.text')}</p>
      <div className="game-crashed-actions">
        {chunk ? (
          <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>
            🔄 {t('games.crashed.reload')}
          </button>
        ) : (
          <button type="button" className="btn btn-primary" onClick={onRetry}>🔄 {t('games.crashed.retry')}</button>
        )}
        {onClose && <button type="button" className="btn" onClick={onClose}>{t('games.close')}</button>}
      </div>
      <p className="game-crashed-detail">{String(error?.message || error).slice(0, 300)}</p>
    </div>
  );
};

class Boundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('[juego] error:', error, info?.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <Fallback
          error={this.state.error}
          onRetry={() => this.setState({ error: null })}
          onClose={this.props.onClose}
        />
      );
    }
    return this.props.children;
  }
}

const GameErrorBoundary = (props) => <Boundary {...props} />;

export default GameErrorBoundary;
