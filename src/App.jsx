import React, { useEffect, useState } from 'react';
import {
  getPublicCatalog,
  getPublicCategory,
  getPublicInformation,
} from './services/publicApi.js';
import {
  cancelClientApartado,
  cancelClientOrder,
  cancelClientRecord,
  cancelClientReservation,
  confirmClientApartado,
  createClientApartado,
  createClientOrder,
  createClientReservation,
  createClientRecord,
  getClientApartados,
  getClientOrders,
  getClientPayments,
  getClientProfile,
  getClientRecord,
  getClientRecords,
  getClientReservations,
  getReservationAvailability,
  loginClient,
  logoutClient,
  registerClient,
  payClientApartado,
  payClientOrder,
  payClientReservation,
  updateClientProfile,
} from './services/clientApi.js';
import {
  clearClientSession,
  getClientSession,
  hasExpiredClientToken,
  saveClientSession,
} from './services/clientSession.js';
import {
  getTemporarySelections,
  saveTemporarySelections,
} from './services/temporarySelections.js';

const categoryArt = ['◈', '⌂', '✳', '◎', '◇', '↗'];
const ORIENTATION_TIMES = ['09:00', '10:00', '11:00', '13:00', '14:00', '15:00'];
const ORDER_UNIT_PRICE = 100;
const PAYMENT_METHOD_LABELS = {
  tarjeta_simulada: 'Tarjeta (simulada)',
  transferencia_simulada: 'Transferencia (simulada)',
  paypal_simulado: 'PayPal (sandbox simulado)',
  tarjeta_fondos_insuficientes: 'Tarjeta (fondos insuficientes)',
  tarjeta_simulada_rechazada: 'Tarjeta (rechazo simulado)',
  pasarela_error_comunicacion: 'Error de comunicación con pasarela',
};

const PAYMENT_METHOD_OPTIONS = [
  { value: 'tarjeta_simulada', label: 'Tarjeta (simulada · aprueba)' },
  { value: 'transferencia_simulada', label: 'Transferencia (simulada · aprueba)' },
  { value: 'paypal_simulado', label: 'PayPal sandbox (simulado · aprueba)' },
  { value: 'tarjeta_fondos_insuficientes', label: 'Tarjeta (simula fondos insuficientes)' },
  { value: 'tarjeta_simulada_rechazada', label: 'Tarjeta (simula rechazo general)' },
  { value: 'pasarela_error_comunicacion', label: 'Pasarela (simula error de comunicación)' },
];

function Header({ session, onLogout, selections }) {
  const cartTotal = selections.cart.reduce((total, item) => total + item.quantity, 0);

  return (
    <header className="topbar">
      <a className="brand" href="/" aria-label="Observatorio, inicio">
        <span className="brand-mark" aria-hidden="true">o</span>
        <span>observatorio<span className="brand-dot">.</span></span>
      </a>
      <nav aria-label="Navegación principal">
        <a href="#areas">Áreas de atención</a>
        <a href="#como-funciona">Cómo funciona</a>
      </nav>
      <nav className="temporary-nav" aria-label="Mis selecciones temporales">
        <a href="/carrito">Selección <b>{cartTotal}</b></a>
        <a href="/favoritos">Intereses <b>{selections.favorites.length}</b></a>
        <a href="/apartados">Apartados <b>{selections.reservations.length}</b></a>
      </nav>
      <div className="public-nav-actions">
        {session ? (
          <>
            <a className="header-link" href="/mi-cuenta">Mi cuenta</a>
            <button className="header-link header-logout" type="button" onClick={onLogout}>Salir</button>
          </>
        ) : (
          <>
            <a className="header-link" href="/login">Iniciar sesión</a>
            <a className="header-register" href="/registro">Crear cuenta <span aria-hidden="true">↗</span></a>
          </>
        )}
      </div>
    </header>
  );
}

function Illustration({ index = 0 }) {
  return (
    <div className={`category-art category-art--${index % 4}`} aria-hidden="true">
      <span>{categoryArt[index % categoryArt.length]}</span>
      <i />
      <i />
    </div>
  );
}

function CategoryCard({
  category,
  index,
  onOpen,
  onAddToCart,
  onToggleFavorite,
  isFavorite,
}) {
  return (
    <article className="category-card">
      <button className="category-card-main" onClick={() => onOpen(category.id)} type="button">
        <Illustration index={index} />
        <span className="category-index">0{index + 1} / ÁREA</span>
        <strong>{category.nombre}</strong>
        <span className="category-description">
          {category.descripcion || 'Conoce la información de esta área de atención.'}
        </span>
        <span className="category-action">Ver detalles <span aria-hidden="true">↗</span></span>
      </button>
      <div className="category-card-tools">
        <button type="button" onClick={() => onAddToCart(category.id)}>Añadir a mi selección</button>
        <button
          type="button"
          className={isFavorite ? 'favorite-toggle is-favorite' : 'favorite-toggle'}
          onClick={() => onToggleFavorite(category.id)}
          aria-label={isFavorite ? 'Quitar de mis intereses' : 'Guardar en mis intereses'}
        >
          {isFavorite ? '♥' : '♡'}
        </button>
      </div>
    </article>
  );
}

function LoadingCards() {
  return (
    <div className="category-grid" aria-label="Cargando categorías" aria-busy="true">
      {[1, 2, 3].map((item) => (
        <div className="category-skeleton" key={item}>
          <div className="skeleton-art" />
          <div className="skeleton-line skeleton-line--short" />
          <div className="skeleton-line" />
          <div className="skeleton-line skeleton-line--wide" />
        </div>
      ))}
    </div>
  );
}

function DetailDialog({
  categoryId,
  onClose,
  onAddToCart,
  onToggleFavorite,
  isFavorite,
}) {
  const [category, setCategory] = useState(null);
  const [status, setStatus] = useState('loading');
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let active = true;
    setCategory(null);
    setStatus('loading');
    getPublicCategory(categoryId)
      .then((result) => {
        if (active) {
          setCategory(result);
          setStatus('ready');
        }
      })
      .catch((error) => {
        if (active) {
          setStatus(error.response?.status === 404 ? 'not-found' : 'error');
        }
      });

    return () => { active = false; };
  }, [categoryId, retryCount]);

  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div className="dialog-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section className="detail-dialog" role="dialog" aria-modal="true" aria-labelledby="detail-title">
        <button className="dialog-close" type="button" onClick={onClose} aria-label="Cerrar detalle">×</button>
        {status === 'loading' && <p className="dialog-message">Cargando información…</p>}
        {status === 'not-found' && <p className="dialog-message">No encontramos esa categoría.</p>}
        {status === 'error' && (
          <div className="dialog-message">
            <p>No se pudo cargar el detalle.</p>
            <button type="button" className="text-button" onClick={() => setRetryCount((count) => count + 1)}>Intentar de nuevo</button>
          </div>
        )}
        {status === 'ready' && category && (
          <>
            <Illustration index={category.id} />
            <span className="eyebrow">Área de atención · Información pública</span>
            <h2 id="detail-title">{category.nombre}</h2>
            <p>{category.descripcion || 'Consulta esta categoría para conocer el área de atención relacionada.'}</p>
            <div className="detail-selection-actions">
              <button type="button" className="auth-submit" onClick={() => onAddToCart(category.id)}>
                Añadir a mi selección
              </button>
              <button type="button" className="favorite-detail" onClick={() => onToggleFavorite(category.id)}>
                {isFavorite ? '♥ Quitar de intereses' : '♡ Guardar en intereses'}
              </button>
            </div>
            <p className="privacy-note">La consulta es pública. Los detalles de cada caso solo están disponibles para las personas autorizadas.</p>
          </>
        )}
      </section>
    </div>
  );
}

function getErrorMessage(error) {
  const validationErrors = error.response?.data?.errors;
  const firstValidationError = validationErrors
    ? Object.values(validationErrors).flat()[0]
    : null;

  return firstValidationError || error.message || 'No se pudo completar la solicitud.';
}

function ClientAuthView({ mode, onAuthenticate, notice }) {
  const isRegister = mode === 'register';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      await onAuthenticate(
        isRegister
          ? {
              nombre: name.trim(),
              email: email.trim(),
              password,
              password_confirmation: passwordConfirmation,
            }
          : { email: email.trim(), password },
        isRegister,
      );
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="account-page">
      <header className="account-topbar">
        <a className="brand" href="/">
          <span className="brand-mark" aria-hidden="true">o</span>
          <span>observatorio<span className="brand-dot">.</span></span>
        </a>
        <a className="text-button" href="/">Volver al inicio</a>
      </header>
      <main className="auth-layout">
        <section className="auth-intro">
          <span className="eyebrow">PORTAL DE LA COMUNIDAD</span>
          <h1>{isRegister ? <>Crea tu<br /><em>cuenta.</em></> : <>Qué bueno<br /><em>verte.</em></>}</h1>
          <p>Accede de forma segura para consultar tu perfil y dar seguimiento a tus registros.</p>
        </section>
        <form className="auth-card" onSubmit={submit}>
          <span className="eyebrow">{isRegister ? 'NUEVA CUENTA' : 'ACCESO A TU CUENTA'}</span>
          <h2>{isRegister ? 'Regístrate' : 'Iniciar sesión'}</h2>
          {notice && <p className="form-notice" role="status">{notice}</p>}
          {error && <p className="form-error" role="alert">{error}</p>}
          {isRegister && (
            <>
              <label htmlFor="client-name">Nombre completo</label>
              <input id="client-name" autoComplete="name" minLength={2} maxLength={255} required value={name} onChange={(event) => setName(event.target.value)} />
            </>
          )}
          <label htmlFor="client-email">Correo electrónico</label>
          <input id="client-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
          <label htmlFor="client-password">Contraseña</label>
          <input id="client-password" type="password" autoComplete={isRegister ? 'new-password' : 'current-password'} minLength={8} required value={password} onChange={(event) => setPassword(event.target.value)} />
          {isRegister && (
            <>
              <label htmlFor="client-password-confirmation">Confirma tu contraseña</label>
              <input id="client-password-confirmation" type="password" autoComplete="new-password" minLength={8} required value={passwordConfirmation} onChange={(event) => setPasswordConfirmation(event.target.value)} />
            </>
          )}
          <button className="auth-submit" type="submit" disabled={submitting}>
            {submitting ? 'Procesando…' : isRegister ? 'Crear cuenta' : 'Entrar a mi cuenta'}
            {!submitting && <span aria-hidden="true">→</span>}
          </button>
          <p className="auth-switch">
            {isRegister ? '¿Ya tienes una cuenta?' : '¿Aún no tienes una cuenta?'}
            {' '}<a href={isRegister ? '/login' : '/registro'}>{isRegister ? 'Inicia sesión' : 'Regístrate'}</a>
          </p>
          <p className="auth-privacy">Tu información personal solo es visible para ti y las áreas autorizadas.</p>
        </form>
      </main>
    </div>
  );
}

function ClientAccount({
  session,
  path,
  categories,
  selections,
  onLogout,
  navigate,
  onRemoveTemporaryReservation,
  onSetCartQuantity,
  onRemoveFromCart,
  onClearCart,
}) {
  const [profile, setProfile] = useState(null);
  const [records, setRecords] = useState([]);
  const [orders, setOrders] = useState([]);
  const [apartados, setApartados] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [payments, setPayments] = useState([]);
  const [record, setRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [creatingRecord, setCreatingRecord] = useState(false);
  const [creatingOrder, setCreatingOrder] = useState(false);
  const [creatingApartado, setCreatingApartado] = useState(false);
  const [creatingReservation, setCreatingReservation] = useState(false);
  const [payingOrderId, setPayingOrderId] = useState(null);
  const [payingApartadoId, setPayingApartadoId] = useState(null);
  const [payingReservationId, setPayingReservationId] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('tarjeta_simulada');
  const [orderNotes, setOrderNotes] = useState('');
  const [takenTimes, setTakenTimes] = useState([]);
  const [loadingAvailability, setLoadingAvailability] = useState(false);
  const isRecordDetail = /^\/mis-registros\/\d+\/?$/.test(path);
  const isOrdersPath = /^\/mis-pedidos\/?$/.test(path);
  const isApartadosPath = /^\/mis-apartados\/?$/.test(path);
  const isReservationPath = /^\/mis-reservaciones\/?$/.test(path);
  const isPaymentHistoryPath = /^\/mis-pagos\/?$/.test(path);
  const recordId = isRecordDetail ? path.match(/\d+/)?.[0] : null;
  const [recordForm, setRecordForm] = useState({
    titulo: '',
    descripcion: '',
    ubicacion: '',
    categoria_id: '',
  });
  const [apartadoForm, setApartadoForm] = useState({
    categoria_id: '',
    cantidad: 1,
    fecha_limite: '',
    observaciones: '',
    confirmar: false,
  });
  const [reservationForm, setReservationForm] = useState({
    categoria_id: '',
    fecha: '',
    hora: '',
    observaciones: '',
  });
  const [temporaryReservationId, setTemporaryReservationId] = useState(null);
  const minimumReservationDate = new Date();
  minimumReservationDate.setDate(minimumReservationDate.getDate() + 1);
  const minimumDateString = getLocalDateString(minimumReservationDate);
  const categoryById = new Map(categories.map((category) => [category.id, category]));

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    if (isRecordDetail && recordId) {
      getClientRecord(recordId)
        .then((result) => { if (active) setRecord(result); })
        .catch((requestError) => { if (active) setError(getErrorMessage(requestError)); })
        .finally(() => { if (active) setLoading(false); });
    } else if (isOrdersPath) {
      Promise.all([getClientProfile(), getClientOrders(session.user.id), getClientPayments(session.user.id)])
        .then(([clientProfile, clientOrders, clientPayments]) => {
          if (!active) return;
          setProfile(clientProfile);
          setOrders(Array.isArray(clientOrders) ? clientOrders : []);
          setPayments(Array.isArray(clientPayments) ? clientPayments : []);
        })
        .catch((requestError) => { if (active) setError(getErrorMessage(requestError)); })
        .finally(() => { if (active) setLoading(false); });
    } else if (isApartadosPath) {
      Promise.all([getClientProfile(), getClientApartados(), getClientPayments(session.user.id)])
        .then(([clientProfile, clientApartados, clientPayments]) => {
          if (!active) return;
          setProfile(clientProfile);
          setApartados(Array.isArray(clientApartados) ? clientApartados : []);
          setPayments(Array.isArray(clientPayments) ? clientPayments : []);
        })
        .catch((requestError) => { if (active) setError(getErrorMessage(requestError)); })
        .finally(() => { if (active) setLoading(false); });
    } else if (isReservationPath) {
      Promise.all([getClientProfile(), getClientReservations(), getClientPayments(session.user.id)])
        .then(([clientProfile, clientReservations, clientPayments]) => {
          if (!active) return;
          setProfile(clientProfile);
          setReservations(Array.isArray(clientReservations) ? clientReservations : []);
          setPayments(Array.isArray(clientPayments) ? clientPayments : []);
        })
        .catch((requestError) => { if (active) setError(getErrorMessage(requestError)); })
        .finally(() => { if (active) setLoading(false); });
    } else if (isPaymentHistoryPath) {
      Promise.all([getClientProfile(), getClientPayments(session.user.id)])
        .then(([clientProfile, clientPayments]) => {
          if (!active) return;
          setProfile(clientProfile);
          setPayments(Array.isArray(clientPayments) ? clientPayments : []);
        })
        .catch((requestError) => { if (active) setError(getErrorMessage(requestError)); })
        .finally(() => { if (active) setLoading(false); });
    } else {
      Promise.all([
        getClientProfile(),
        getClientRecords(),
        getClientOrders(session.user.id),
        getClientApartados(),
        getClientReservations(),
        getClientPayments(session.user.id),
      ])
        .then(([clientProfile, response, clientOrders, clientApartados, clientReservations, clientPayments]) => {
          if (!active) return;
          setProfile(clientProfile);
          setRecords(Array.isArray(response.data) ? response.data : []);
          setOrders(Array.isArray(clientOrders) ? clientOrders : []);
          setApartados(Array.isArray(clientApartados) ? clientApartados : []);
          setReservations(Array.isArray(clientReservations) ? clientReservations : []);
          setPayments(Array.isArray(clientPayments) ? clientPayments : []);
        })
        .catch((requestError) => { if (active) setError(getErrorMessage(requestError)); })
        .finally(() => { if (active) setLoading(false); });
    }

    return () => { active = false; };
  }, [isRecordDetail, isOrdersPath, isApartadosPath, isReservationPath, isPaymentHistoryPath, recordId, session.user.id]);

  useEffect(() => {
    if (
      !isReservationPath
      || !reservationForm.categoria_id
      || !reservationForm.fecha
      || reservationForm.fecha < minimumDateString
    ) {
      setTakenTimes([]);
      return;
    }

    let active = true;
    setLoadingAvailability(true);
    getReservationAvailability(Number(reservationForm.categoria_id), reservationForm.fecha)
      .then((data) => {
        if (!active) return;
        setTakenTimes(Array.isArray(data?.horarios_ocupados) ? data.horarios_ocupados : []);
      })
      .catch(() => {
        if (active) setTakenTimes([]);
      })
      .finally(() => {
        if (active) setLoadingAvailability(false);
      });

    return () => { active = false; };
  }, [isReservationPath, reservationForm.categoria_id, reservationForm.fecha, minimumDateString]);

  async function saveProfile(event) {
    event.preventDefault();
    setError('');
    setNotice('');
    setSavingProfile(true);

    try {
      const updatedProfile = await updateClientProfile({
        nombre: profile.nombre,
        email: profile.email,
      });
      setProfile(updatedProfile);
      saveClientSession(session.token, updatedProfile);
      setNotice('Tu perfil se actualizó correctamente.');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSavingProfile(false);
    }
  }

  async function submitRecord(event) {
    event.preventDefault();
    setError('');
    setNotice('');

    if (recordForm.titulo.trim().length < 5) {
      setError('El título debe tener al menos 5 caracteres.');
      return;
    }
    if (recordForm.descripcion.trim().length < 10) {
      setError('La descripción debe tener al menos 10 caracteres.');
      return;
    }
    if (!recordForm.ubicacion.trim() || !recordForm.categoria_id) {
      setError('Completa la ubicación y el área de atención.');
      return;
    }

    setCreatingRecord(true);

    try {
      const created = await createClientRecord({
        ...recordForm,
        fecha: new Date().toISOString(),
        categoria_id: Number(recordForm.categoria_id),
      });
      setRecords((current) => [created, ...current]);
      setRecordForm({ titulo: '', descripcion: '', ubicacion: '', categoria_id: '' });
      setNotice('Tu registro se creó correctamente.');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setCreatingRecord(false);
    }
  }

  async function submitOrderFromCart(event) {
    event.preventDefault();
    setError('');
    setNotice('');

    if (selections.cart.length === 0) {
      setError('Tu selección está vacía. Agrega al menos un área desde el catálogo antes de confirmar.');
      return;
    }

    const invalidItem = selections.cart.find((item) => (
      !categoryById.has(item.categoryId) || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 5
    ));
    if (invalidItem) {
      setError('Uno de los elementos de tu selección ya no está disponible o tiene una cantidad inválida.');
      return;
    }

    setCreatingOrder(true);
    try {
      const created = await createClientOrder({
        items: selections.cart.map((item) => ({
          categoria_id: item.categoryId,
          cantidad: item.quantity,
        })),
        observaciones: orderNotes.trim() || null,
      });
      setOrders((current) => [created, ...current]);
      setOrderNotes('');
      onClearCart();
      setNotice(`Pedido ${created.folio} generado correctamente (previo al pago).`);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setCreatingOrder(false);
    }
  }

  async function cancelOrder(id) {
    if (!window.confirm('¿Quieres cancelar este pedido pendiente?')) return;

    setError('');
    setNotice('');
    try {
      const cancelled = await cancelClientOrder(id);
      setOrders((current) => current.map((item) => (item.id === cancelled.id ? cancelled : item)));
      setNotice(`El pedido ${cancelled.folio} se canceló correctamente.`);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }

  async function submitApartado(event) {
    event.preventDefault();
    setError('');
    setNotice('');

    const categoryId = Number(apartadoForm.categoria_id);
    const quantity = Number(apartadoForm.cantidad);
    if (!categoryById.has(categoryId)) {
      setError('Selecciona un área válida del catálogo.');
      return;
    }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 5) {
      setError('La cantidad debe estar entre 1 y 5.');
      return;
    }
    if (!apartadoForm.fecha_limite || apartadoForm.fecha_limite < minimumDateString) {
      setError('La fecha límite debe ser posterior al día de hoy.');
      return;
    }

    setCreatingApartado(true);
    try {
      const created = await createClientApartado({
        categoria_id: categoryId,
        cantidad: quantity,
        fecha_limite: apartadoForm.fecha_limite,
        observaciones: apartadoForm.observaciones.trim() || null,
        confirmar: Boolean(apartadoForm.confirmar),
      });
      setApartados((current) => [created, ...current]);
      setApartadoForm({ categoria_id: '', cantidad: 1, fecha_limite: '', observaciones: '', confirmar: false });
      setNotice(created.estado === 'Confirmado'
        ? 'El apartado quedó confirmado correctamente.'
        : 'El apartado quedó registrado como pendiente.');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setCreatingApartado(false);
    }
  }

  async function confirmApartado(id) {
    setError('');
    setNotice('');
    try {
      const confirmed = await confirmClientApartado(id);
      setApartados((current) => current.map((item) => (item.id === confirmed.id ? confirmed : item)));
      setNotice('El apartado se confirmó correctamente.');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }

  async function cancelApartado(id) {
    if (!window.confirm('¿Quieres cancelar este apartado?')) return;

    setError('');
    setNotice('');
    try {
      const cancelled = await cancelClientApartado(id);
      setApartados((current) => current.map((item) => (item.id === cancelled.id ? cancelled : item)));
      setNotice('El apartado se canceló correctamente.');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }

  async function cancelRecord(id) {
    if (!window.confirm('¿Quieres cancelar este registro? Se retirará de tu lista.')) return;

    setError('');
    setNotice('');
    try {
      await cancelClientRecord(id);
      setRecords((current) => current.filter((item) => item.id !== Number(id)));
      setRecord(null);
      setNotice('El registro se canceló y se retiró de tu lista.');
      if (isRecordDetail) navigate('/mis-registros');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }

  function useTemporaryReservation(item) {
    setReservationForm({
      categoria_id: String(item.categoryId),
      fecha: item.date,
      hora: item.time,
      observaciones: '',
    });
    setTemporaryReservationId(item.id);
    setNotice('Revisa el área, fecha y horario antes de enviar la solicitud.');
  }

  async function submitReservation(event) {
    event.preventDefault();
    setError('');
    setNotice('');

    if (!categoryById.has(Number(reservationForm.categoria_id))) {
      setError('Selecciona un área de atención válida.');
      return;
    }
    if (!reservationForm.fecha || reservationForm.fecha < minimumDateString) {
      setError('La fecha debe ser posterior al día de hoy.');
      return;
    }
    if (!ORIENTATION_TIMES.includes(reservationForm.hora)) {
      setError('Selecciona un horario válido.');
      return;
    }
    if (takenTimes.includes(reservationForm.hora)) {
      setError('Ese horario ya está ocupado para la fecha y área seleccionadas. Elige otro.');
      return;
    }

    setCreatingReservation(true);

    try {
      const created = await createClientReservation({
        ...reservationForm,
        categoria_id: Number(reservationForm.categoria_id),
      });
      setReservations((current) => [created, ...current]);
      setTakenTimes((current) => [...current, created.hora?.slice(0, 5)].filter(Boolean));
      setReservationForm({ categoria_id: '', fecha: '', hora: '', observaciones: '' });
      if (temporaryReservationId !== null) {
        onRemoveTemporaryReservation(temporaryReservationId);
      }
      setTemporaryReservationId(null);
      setNotice('La solicitud quedó registrada y está pendiente de confirmación.');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setCreatingReservation(false);
    }
  }

  async function cancelReservation(id) {
    if (!window.confirm('¿Quieres cancelar esta solicitud de reservación?')) return;

    setError('');
    setNotice('');
    try {
      const cancelled = await cancelClientReservation(id);
      setReservations((current) => current.map((item) => (
        item.id === cancelled.id ? cancelled : item
      )));
      setNotice('La solicitud se canceló correctamente.');
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }

  async function submitOrderPayment(order) {
    setError('');
    setNotice('');

    if (!session?.token || hasExpiredClientToken()) {
      setError('Tu sesión venció. Inicia sesión nuevamente antes de pagar.');
      return;
    }
    if (!order || order.usuario_id !== session.user.id) {
      setError('No tienes permiso para pagar este pedido.');
      return;
    }
    if (order.estado === 'Cancelado') {
      setError('No se puede pagar un pedido cancelado.');
      return;
    }
    if (order.estado === 'Pagado' || order.estado_pago === 'Aprobado') {
      setError('Este pedido ya fue pagado.');
      return;
    }
    if (Number(order.total) <= 0) {
      setError('El monto del pedido no es válido.');
      return;
    }

    setPayingOrderId(order.id);
    try {
      const idempotencyKey = `ord-${order.id}-${Date.now()}`;
      const payment = await payClientOrder(order.id, paymentMethod, idempotencyKey);
      setPayments((current) => [payment, ...current]);
      if (payment.pedido) {
        setOrders((current) => current.map((item) => (
          item.id === order.id ? payment.pedido : item
        )));
      }
      if (payment.estado === 'Aprobado') {
        setNotice(`Pago aprobado (${payment.numero_transaccion}). El pedido ${order.folio} quedó PAGADO.`);
      } else {
        setError(payment.respuesta_pasarela?.message || 'La pasarela rechazó el pago.');
      }
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setPayingOrderId(null);
    }
  }

  async function submitApartadoPayment(apartado) {
    setError('');
    setNotice('');

    if (!session?.token || hasExpiredClientToken()) {
      setError('Tu sesión venció. Inicia sesión nuevamente antes de pagar.');
      return;
    }
    if (apartado.estado === 'Cancelado' || apartado.estado === 'Expirado') {
      setError(`No se puede pagar un apartado en estado ${apartado.estado}.`);
      return;
    }
    if (apartado.estado_pago === 'Aprobado') {
      setError('Este apartado ya fue pagado.');
      return;
    }

    setPayingApartadoId(apartado.id);
    try {
      const idempotencyKey = `apa-${apartado.id}-${Date.now()}`;
      const payment = await payClientApartado(apartado.id, paymentMethod, idempotencyKey);
      setPayments((current) => [payment, ...current]);
      if (payment.apartado) {
        setApartados((current) => current.map((item) => (
          item.id === apartado.id ? payment.apartado : item
        )));
      }
      if (payment.estado === 'Aprobado') {
        setNotice(`Pago aprobado (${payment.numero_transaccion}). Apartado #${apartado.id} confirmado.`);
      } else {
        setError(payment.respuesta_pasarela?.message || 'La pasarela rechazó el pago.');
      }
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setPayingApartadoId(null);
    }
  }

  async function submitPayment(reservationId) {
    setError('');
    setNotice('');
    setPayingReservationId(reservationId);

    try {
      const idempotencyKey = `res-${reservationId}-${Date.now()}`;
      const payment = await payClientReservation(reservationId, paymentMethod, idempotencyKey);
      setPayments((current) => [payment, ...current]);
      if (payment.estado === 'Aprobado') {
        setNotice(`Pago simulado aprobado (${payment.numero_transaccion}). No se realizó ningún cobro real.`);
      } else {
        setError(payment.respuesta_pasarela?.message || 'El simulador rechazó la transacción. No se realizó ningún cobro real.');
      }
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setPayingReservationId(null);
    }
  }

  function getReservationPayment(reservationId) {
    return payments.find((payment) => payment.reservacion_id === reservationId
      && payment.estado === 'Aprobado');
  }

  return (
    <div className="account-page">
      <header className="account-topbar">
        <a className="brand" href="/">
          <span className="brand-mark" aria-hidden="true">o</span>
          <span>observatorio<span className="brand-dot">.</span></span>
        </a>
        <nav className="account-nav">
          <a href="/mi-cuenta">Mi cuenta</a>
          <a href="/perfil">Mi perfil</a>
          <a href="/mis-pedidos">Mis pedidos</a>
          <a href="/mis-apartados">Mis apartados</a>
          <a href="/mis-reservaciones">Mis reservaciones</a>
          <a href="/mis-registros">Mis registros</a>
          <a href="/mis-pagos">Historial simulado</a>
          <a href="/carrito">Mi selección ({selections.cart.reduce((total, item) => total + item.quantity, 0)})</a>
          <a href="/favoritos">Mis intereses ({selections.favorites.length})</a>
          <button type="button" className="header-link header-logout" onClick={onLogout}>Cerrar sesión</button>
        </nav>
      </header>
      <main className="account-content">
        <div className="account-welcome">
          <span className="eyebrow">ÁREA PRIVADA · CUENTA #{session.user.id}</span>
          <h1>Hola, <em>{session.user.nombre.split(' ')[0]}.</em></h1>
          <p>Desde aquí puedes revisar tu perfil, tus registros y tus solicitudes de reservación.</p>
        </div>

        {error && <p className="form-error account-alert" role="alert">{error}</p>}
        {notice && <p className="form-notice account-alert" role="status">{notice}</p>}
        {loading && <div className="account-panel account-loading">Cargando tus datos protegidos…</div>}
        {!loading && isRecordDetail && record && (
          <section className="account-panel">
            <button type="button" className="text-button" onClick={() => navigate('/mis-registros')}>← Volver a mis registros</button>
            <span className="eyebrow">REGISTRO #{record.id}</span>
            <h2>{record.titulo}</h2>
            <p>{record.descripcion}</p>
            <div className="record-facts">
              <span><b>Estado</b>{record.estado?.nombre || 'En revisión'}</span>
              <span><b>Categoría</b>{record.categoria?.nombre || 'Sin categoría'}</span>
              <span><b>Ubicación</b>{record.ubicacion}</span>
              <span><b>Fecha</b>{record.fecha ? new Date(record.fecha).toLocaleDateString('es-MX') : 'No disponible'}</span>
            </div>
            <button type="button" className="cancel-record-button" onClick={() => cancelRecord(record.id)}>Cancelar este registro</button>
          </section>
        )}
        {!loading && isOrdersPath && (
          <>
            <section className="account-panel reservation-account-panel">
              <div className="account-panel-heading">
                <div><span className="eyebrow">CONVERSIÓN DE SELECCIÓN · PREVIO AL PAGO</span><h2>Confirmar pedido</h2></div>
                <span className="profile-id">{selections.cart.reduce((sum, item) => sum + item.quantity, 0)} en selección</span>
              </div>
              {selections.cart.length === 0 ? (
                <p className="account-muted">
                  Tu selección está vacía. Puedes añadir áreas desde el <a href="/#areas">catálogo</a> o revisar <a href="/carrito">mi selección</a>.
                </p>
              ) : (
                <form className="profile-form" onSubmit={submitOrderFromCart}>
                  <div className="order-preview-list">
                    {selections.cart.map((item) => {
                      const category = categoryById.get(item.categoryId);
                      const importe = item.quantity * ORDER_UNIT_PRICE;
                      return (
                        <div className="order-preview-row" key={item.categoryId}>
                          <div>
                            <strong>{category?.nombre || `Área #${item.categoryId}`}</strong>
                            <small>${ORDER_UNIT_PRICE.toFixed(2)} MXN c/u · Importe ${importe.toFixed(2)} MXN</small>
                          </div>
                          <div className="selection-quantity">
                            <div>
                              <button type="button" onClick={() => onSetCartQuantity(item.categoryId, item.quantity - 1)} disabled={item.quantity <= 1} aria-label="Reducir cantidad">−</button>
                              <output>{item.quantity}</output>
                              <button type="button" onClick={() => onSetCartQuantity(item.categoryId, item.quantity + 1)} disabled={item.quantity >= 5} aria-label="Aumentar cantidad">+</button>
                            </div>
                            <button type="button" className="temporary-remove" onClick={() => onRemoveFromCart(item.categoryId)}>Quitar</button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <p className="order-total-line">
                    Total estimado del pedido: <strong>${(selections.cart.reduce((sum, item) => sum + item.quantity * ORDER_UNIT_PRICE, 0)).toFixed(2)} MXN</strong>
                  </p>
                  <label htmlFor="order-notes">Observaciones</label>
                  <textarea
                    id="order-notes"
                    rows={3}
                    maxLength={1000}
                    placeholder="Agrega indicaciones o comentarios para tu pedido"
                    value={orderNotes}
                    onChange={(event) => setOrderNotes(event.target.value)}
                  />
                  <button className="auth-submit" type="submit" disabled={creatingOrder}>
                    {creatingOrder ? 'Generando pedido…' : 'Confirmar y generar pedido'}
                  </button>
                </form>
              )}
            </section>

            <section className="account-panel reservation-list-panel">
              <div className="account-panel-heading">
                <div><span className="eyebrow">CONSULTA PROPIA · API REST</span><h2>Mis pedidos</h2></div>
                <span className="profile-id">{orders.length} total</span>
              </div>
              {orders.length > 0 && (
                <div className="payment-method-picker">
                  <label htmlFor="order-payment-method">Método de pago (pasarela simulada)</label>
                  <select
                    id="order-payment-method"
                    value={paymentMethod}
                    onChange={(event) => setPaymentMethod(event.target.value)}
                  >
                    {PAYMENT_METHOD_OPTIONS.map((option) => (
                      <option value={option.value} key={option.value}>{option.label}</option>
                    ))}
                  </select>
                </div>
              )}
              {orders.length === 0 ? (
                <p className="account-muted">Todavía no tienes pedidos registrados.</p>
              ) : (
                <div className="reservation-list">
                  {orders.map((order) => (
                    <article className="order-item" key={order.id}>
                      <div className="payment-item-heading">
                        <div>
                          <span className="eyebrow">{order.folio} · {order.estado}</span>
                          <h3>Total: ${Number(order.total).toFixed(2)} MXN</h3>
                          <p>
                            Fecha: {order.fecha ? new Date(order.fecha).toLocaleString('es-MX') : ''}
                            {' · '}Pago: {order.estado_pago || 'Pendiente'}
                            {order.confirmacion_transaccion ? ` · ${order.confirmacion_transaccion}` : ''}
                            {order.referencia_bancaria ? ` · Ref: ${order.referencia_bancaria}` : ''}
                          </p>
                          {order.observaciones && <p>Observaciones: {order.observaciones}</p>}
                        </div>
                        <div className="reservation-actions">
                          {order.estado === 'Pagado' || order.estado_pago === 'Aprobado' ? (
                            <span className="payment-approved">Pagado · {order.confirmacion_transaccion || 'Aprobado'}</span>
                          ) : (
                            <button
                              className="auth-submit reservation-pay-button"
                              type="button"
                              disabled={order.estado === 'Cancelado' || payingOrderId === order.id}
                              onClick={() => submitOrderPayment(order)}
                            >
                              {payingOrderId === order.id ? 'Procesando pago…' : `Pagar pedido · $${Number(order.total).toFixed(2)} MXN`}
                            </button>
                          )}
                          {order.estado === 'Pendiente' && (
                            <button className="temporary-remove" type="button" onClick={() => cancelOrder(order.id)}>
                              Cancelar pedido
                            </button>
                          )}
                        </div>
                      </div>
                      {Array.isArray(order.detalles) && order.detalles.length > 0 && (
                        <ul className="order-details-list">
                          {order.detalles.map((detail) => (
                            <li key={detail.id}>
                              <span>{detail.categoria?.nombre || `Elemento #${detail.categoria_id}`}</span>
                              <span>{detail.cantidad} × ${Number(detail.precio).toFixed(2)} = <strong>${Number(detail.importe).toFixed(2)} MXN</strong></span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
        {!loading && isApartadosPath && (
          <>
            <section className="account-panel reservation-account-panel">
              <span className="eyebrow">RESERVA TEMPORAL EN API · PREVIO AL PAGO</span>
              <h2>Nuevo apartado</h2>
              <p>Aparta un área de atención indicando cantidad y fecha límite. Podrás confirmarlo o cancelarlo mientras siga vigente.</p>
              <form className="profile-form reservation-form" onSubmit={submitApartado}>
                <label htmlFor="apartado-category">Elemento / Área</label>
                <select
                  id="apartado-category"
                  required
                  value={apartadoForm.categoria_id}
                  onChange={(event) => setApartadoForm({ ...apartadoForm, categoria_id: event.target.value })}
                >
                  <option value="">Selecciona un área</option>
                  {categories.map((category) => <option value={category.id} key={category.id}>{category.nombre}</option>)}
                </select>

                <label htmlFor="apartado-quantity">Cantidad</label>
                <input
                  id="apartado-quantity"
                  type="number"
                  min={1}
                  max={5}
                  required
                  value={apartadoForm.cantidad}
                  onChange={(event) => setApartadoForm({ ...apartadoForm, cantidad: Number(event.target.value) })}
                />

                <label htmlFor="apartado-date">Fecha límite</label>
                <input
                  id="apartado-date"
                  type="date"
                  min={minimumDateString}
                  required
                  value={apartadoForm.fecha_limite}
                  onChange={(event) => setApartadoForm({ ...apartadoForm, fecha_limite: event.target.value })}
                />

                <label htmlFor="apartado-notes">Observaciones</label>
                <textarea
                  id="apartado-notes"
                  rows={2}
                  maxLength={1000}
                  value={apartadoForm.observaciones}
                  onChange={(event) => setApartadoForm({ ...apartadoForm, observaciones: event.target.value })}
                />

                <label htmlFor="apartado-confirm">Confirmar al crear</label>
                <input
                  id="apartado-confirm"
                  type="checkbox"
                  checked={apartadoForm.confirmar}
                  onChange={(event) => setApartadoForm({ ...apartadoForm, confirmar: event.target.checked })}
                />

                <button className="auth-submit" type="submit" disabled={creatingApartado}>
                  {creatingApartado ? 'Guardando…' : 'Registrar apartado'}
                </button>
              </form>
            </section>

            <section className="account-panel reservation-list-panel">
              <div className="account-panel-heading">
                <div><span className="eyebrow">ESTADOS: PENDIENTE, CONFIRMADO, CANCELADO, EXPIRADO</span><h2>Mis apartados</h2></div>
                <span className="profile-id">{apartados.length} total</span>
              </div>
              {apartados.length > 0 && (
                <div className="payment-method-picker">
                  <label htmlFor="apartado-payment-method">Método de pago (pasarela simulada)</label>
                  <select
                    id="apartado-payment-method"
                    value={paymentMethod}
                    onChange={(event) => setPaymentMethod(event.target.value)}
                  >
                    {PAYMENT_METHOD_OPTIONS.map((option) => (
                      <option value={option.value} key={option.value}>{option.label}</option>
                    ))}
                  </select>
                </div>
              )}
              {apartados.length === 0 ? (
                <p className="account-muted">Todavía no tienes apartados registrados en tu cuenta.</p>
              ) : (
                <div className="reservation-list">
                  {apartados.map((item) => {
                    const apartadoTotal = item.cantidad * ORDER_UNIT_PRICE;
                    const isPaid = item.estado_pago === 'Aprobado';
                    const isClosed = item.estado === 'Cancelado' || item.estado === 'Expirado';
                    return (
                      <article className="reservation-item" key={item.id}>
                        <div>
                          <span className="eyebrow">APARTADO #{item.id} · {item.estado}</span>
                          <h3>{item.categoria?.nombre || 'Área de atención'} (×{item.cantidad}) · ${apartadoTotal.toFixed(2)} MXN</h3>
                          <p>
                            Fecha límite: {item.fecha_limite ? new Date(`${item.fecha_limite}T00:00:00`).toLocaleDateString('es-MX') : ''}
                            {' · '}Pago: {item.estado_pago || 'Pendiente'}
                            {item.confirmacion_transaccion ? ` · ${item.confirmacion_transaccion}` : ''}
                          </p>
                          {item.observaciones && <p>{item.observaciones}</p>}
                        </div>
                        <div className="reservation-actions">
                          {isPaid ? (
                            <span className="payment-approved">Pagado · {item.confirmacion_transaccion || 'Aprobado'}</span>
                          ) : (
                            <button
                              className="auth-submit reservation-pay-button"
                              type="button"
                              disabled={isClosed || payingApartadoId === item.id}
                              onClick={() => submitApartadoPayment(item)}
                            >
                              {payingApartadoId === item.id ? 'Procesando…' : `Pagar apartado · $${apartadoTotal.toFixed(2)} MXN`}
                            </button>
                          )}
                          {item.estado === 'Pendiente' && (
                            <button className="temporary-remove" type="button" onClick={() => confirmApartado(item.id)}>
                              Confirmar sin pagar
                            </button>
                          )}
                          {(item.estado === 'Pendiente' || item.estado === 'Confirmado') && !isPaid && (
                            <button className="temporary-remove" type="button" onClick={() => cancelApartado(item.id)}>
                              Cancelar apartado
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}
        {!loading && isReservationPath && (
          <>
            <section className="account-panel reservation-panel reservation-account-panel">
              <span className="eyebrow">SIMULACIÓN EDUCATIVA · SIN COBRO REAL</span>
              <h2>Solicitar orientación</h2>
              <p>La solicitud no confirma disponibilidad. El pago de $100 MXN es solo demostrativo: no se conecta a una pasarela real y no se captura información bancaria.</p>

              {selections.reservations.length > 0 && (
                <div className="reservation-imports">
                  <span className="eyebrow">PREFERENCIAS TEMPORALES</span>
                  <p>Puedes recuperar una preferencia guardada en esta pestaña:</p>
                  {selections.reservations.map((item) => {
                    const category = categories.find((entry) => entry.id === item.categoryId);
                    return (
                      <button
                        type="button"
                        className="temporary-preference"
                        key={item.id}
                        disabled={!category}
                        onClick={() => useTemporaryReservation(item)}
                      >
                        {category?.nombre || 'Área no disponible'} · {item.date} · {item.time}
                      </button>
                    );
                  })}
                </div>
              )}

              <form className="profile-form reservation-form" onSubmit={submitReservation}>
                <label htmlFor="client-reservation-category">Área de atención</label>
                <select
                  id="client-reservation-category"
                  required
                  value={reservationForm.categoria_id}
                  onChange={(event) => {
                    setReservationForm({ ...reservationForm, categoria_id: event.target.value });
                  }}
                >
                  <option value="">Selecciona un área</option>
                  {categories.map((category) => <option value={category.id} key={category.id}>{category.nombre}</option>)}
                </select>

                <label htmlFor="client-reservation-date">Fecha</label>
                <input
                  id="client-reservation-date"
                  type="date"
                  required
                  min={minimumDateString}
                  value={reservationForm.fecha}
                  onChange={(event) => {
                    setReservationForm({ ...reservationForm, fecha: event.target.value, hora: '' });
                  }}
                />

                <label htmlFor="client-reservation-time">Horario</label>
                <select
                  id="client-reservation-time"
                  required
                  value={reservationForm.hora}
                  onChange={(event) => {
                    setReservationForm({ ...reservationForm, hora: event.target.value });
                  }}
                >
                  <option value="">
                    {loadingAvailability ? 'Consultando disponibilidad…' : 'Selecciona un horario'}
                  </option>
                  {ORIENTATION_TIMES.map((time) => {
                    const occupied = takenTimes.includes(time);
                    return (
                      <option value={time} key={time} disabled={occupied}>
                        {occupied ? `${time} (Ocupado)` : time}
                      </option>
                    );
                  })}
                </select>

                <label htmlFor="client-reservation-notes">Comentarios</label>
                <textarea
                  id="client-reservation-notes"
                  maxLength={1000}
                  rows={3}
                  value={reservationForm.observaciones}
                  onChange={(event) => setReservationForm({ ...reservationForm, observaciones: event.target.value })}
                />
                <button className="auth-submit" type="submit" disabled={creatingReservation}>
                  {creatingReservation ? 'Enviando…' : 'Enviar solicitud'}
                </button>
              </form>
            </section>

            <section className="account-panel reservation-list-panel">
              <div className="account-panel-heading">
                <div><span className="eyebrow">HISTORIAL DE LA API</span><h2>Mis reservaciones</h2></div>
                <span className="profile-id">{reservations.length} total</span>
              </div>
              {reservations.length > 0 && (
                <div className="payment-method-picker">
                  <label htmlFor="simulation-payment-method">Método para la simulación</label>
                  <select
                    id="simulation-payment-method"
                    value={paymentMethod}
                    onChange={(event) => setPaymentMethod(event.target.value)}
                  >
                    {PAYMENT_METHOD_OPTIONS.map((option) => (
                      <option value={option.value} key={option.value}>{option.label}</option>
                    ))}
                  </select>
                </div>
              )}
              {reservations.length === 0 ? (
                <p className="account-muted">Todavía no tienes solicitudes de reservación.</p>
              ) : (
                <div className="reservation-list">
                  {reservations.map((item) => (
                    <article className="reservation-item" key={item.id}>
                      <div>
                        <span className="eyebrow">FOLIO #{item.id} · {item.estado}</span>
                        <h3>{item.categoria?.nombre || 'Área de atención'}</h3>
                        <p>
                          {item.fecha ? new Date(`${item.fecha}T00:00:00`).toLocaleDateString('es-MX') : ''}
                          {' · '}{item.hora?.slice(0, 5)}
                        </p>
                        {item.observaciones && <p>{item.observaciones}</p>}
                      </div>
                      <div className="reservation-actions">
                        {getReservationPayment(item.id) ? (
                          <span className="payment-approved">Pago simulado aprobado</span>
                        ) : (
                          <button
                            className="auth-submit reservation-pay-button"
                            type="button"
                            disabled={item.estado === 'Cancelada' || payingReservationId === item.id}
                            onClick={() => submitPayment(item.id)}
                          >
                            {payingReservationId === item.id ? 'Procesando…' : 'Simular pago · $100 MXN'}
                          </button>
                        )}
                        {item.estado === 'Pendiente' && (
                          <button className="temporary-remove" type="button" onClick={() => cancelReservation(item.id)}>
                            Cancelar solicitud
                          </button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
        {!loading && isPaymentHistoryPath && (
          <section className="account-panel reservation-list-panel payment-history-panel">
            <div className="account-panel-heading">
              <div><span className="eyebrow">TRANSACCIONES DE TU CUENTA</span><h2>Historial de pagos simulados</h2></div>
              <span className="profile-id">{payments.length} total</span>
            </div>
            <p className="payment-disclaimer">Estos registros son demostrativos: no representan cobros, cargos bancarios ni confirmaciones de cita.</p>
            {payments.length === 0 ? (
              <p className="account-muted">Todavía no tienes transacciones simuladas.</p>
            ) : (
              <div className="payment-list">
                {payments.map((payment) => {
                  const targetTitle = payment.pedido
                    ? `Pedido ${payment.pedido.folio}`
                    : payment.apartado
                      ? `${payment.apartado.categoria?.nombre || 'Apartado'} · Apartado #${payment.apartado_id}`
                      : `${payment.reservacion?.categoria?.nombre || 'Orientación'} · Reservación #${payment.reservacion_id}`;
                  return (
                    <article className="payment-item" key={payment.id}>
                      <div className="payment-item-heading">
                        <div>
                          <span className="eyebrow">{payment.numero_transaccion}</span>
                          <h3>{targetTitle}</h3>
                        </div>
                        <span className={payment.estado === 'Aprobado' ? 'payment-approved' : 'payment-rejected'}>{payment.estado}</span>
                      </div>
                      <dl>
                        <div><dt>Fecha y hora de transacción</dt><dd>{new Date(payment.fecha_transaccion).toLocaleString('es-MX')}</dd></div>
                        <div><dt>Método</dt><dd>{PAYMENT_METHOD_LABELS[payment.metodo] || payment.metodo}</dd></div>
                        <div><dt>Pasarela</dt><dd>{payment.pasarela || payment.respuesta_pasarela?.gateway || 'Simulador educativo'}</dd></div>
                        <div><dt>Monto</dt><dd>${Number(payment.monto).toFixed(2)} MXN</dd></div>
                        <div><dt>Referencia de pasarela</dt><dd>{payment.referencia_pasarela}</dd></div>
                      </dl>
                      <p>{payment.respuesta_pasarela?.message}</p>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}
        {!loading && !isRecordDetail && !isOrdersPath && !isApartadosPath && !isReservationPath && !isPaymentHistoryPath && (
          <>
            <section className="account-panel account-summary-panel">
              <div className="account-panel-heading">
                <div>
                  <span className="eyebrow">PANEL DEL USUARIO · {session.user.email}</span>
                  <h2>Resumen de operaciones</h2>
                </div>
                <span className="profile-id">{session.user.nombre}</span>
              </div>
              <div className="summary-cards-grid">
                <a className="summary-stat-card" href="/mis-pedidos">
                  <span className="eyebrow">PEDIDOS</span>
                  <strong>{orders.length}</strong>
                  <small>Ver mis pedidos →</small>
                </a>
                <a className="summary-stat-card" href="/mis-apartados">
                  <span className="eyebrow">APARTADOS</span>
                  <strong>{apartados.length}</strong>
                  <small>Ver mis apartados →</small>
                </a>
                <a className="summary-stat-card" href="/mis-reservaciones">
                  <span className="eyebrow">RESERVACIONES</span>
                  <strong>{reservations.length}</strong>
                  <small>Ver mis reservaciones →</small>
                </a>
                <a className="summary-stat-card" href="/mis-registros">
                  <span className="eyebrow">REGISTROS</span>
                  <strong>{records.length}</strong>
                  <small>Ver mis registros →</small>
                </a>
                <a className="summary-stat-card" href="/mis-pagos">
                  <span className="eyebrow">PAGOS SIMULADOS</span>
                  <strong>{payments.length}</strong>
                  <small>Ver historial →</small>
                </a>
                <a className="summary-stat-card" href="/carrito">
                  <span className="eyebrow">CARRITO TEMPORAL</span>
                  <strong>{selections.cart.reduce((sum, item) => sum + item.quantity, 0)}</strong>
                  <small>Convertir en pedido →</small>
                </a>
              </div>
            </section>

            <div className="account-grid">
            <section className="account-panel">
              <div className="account-panel-heading">
                <div><span className="eyebrow">DATOS PERSONALES</span><h2>Mi perfil</h2></div>
                <span className="profile-id">ID {profile?.id}</span>
              </div>
              {profile && (
                <form className="profile-form" onSubmit={saveProfile}>
                  <label htmlFor="profile-name">Nombre</label>
                  <input id="profile-name" minLength={2} required value={profile.nombre} onChange={(event) => setProfile({ ...profile, nombre: event.target.value })} />
                  <label htmlFor="profile-email">Correo electrónico</label>
                  <input id="profile-email" type="email" required value={profile.email} onChange={(event) => setProfile({ ...profile, email: event.target.value })} />
                  <button className="auth-submit" type="submit" disabled={savingProfile}>{savingProfile ? 'Guardando…' : 'Guardar cambios'}</button>
                </form>
              )}
            </section>

            <section className="account-panel records-panel">
              <div className="account-panel-heading">
                <div><span className="eyebrow">SEGUIMIENTO PERSONAL</span><h2>Mis registros</h2></div>
                <span className="profile-id">{records.length} total</span>
              </div>
              {records.length === 0 ? (
                <p className="account-muted">Todavía no tienes registros. Puedes crear uno usando el formulario.</p>
              ) : (
                <div className="record-list">
                  {records.map((item) => (
                    <div className="record-row" key={item.id}>
                      <a className="record-row-main" href={`/mis-registros/${item.id}`}>
                        <span className="record-row-icon" aria-hidden="true">↗</span>
                        <span className="record-row-copy"><strong>{item.titulo}</strong><small>{item.categoria?.nombre || 'Registro'} · {item.estado?.nombre || 'Pendiente'}</small></span>
                        <span className="record-row-date">{item.fecha ? new Date(item.fecha).toLocaleDateString('es-MX') : ''}</span>
                      </a>
                      <button className="cancel-record-inline" type="button" onClick={() => cancelRecord(item.id)} aria-label={`Cancelar ${item.titulo}`}>Cancelar</button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="account-panel create-record-panel">
              <span className="eyebrow">NUEVA SOLICITUD</span>
              <h2>Crear un registro</h2>
              <form className="profile-form" onSubmit={submitRecord}>
                <label htmlFor="record-title">Título</label>
                <input id="record-title" minLength={5} maxLength={255} required value={recordForm.titulo} onChange={(event) => setRecordForm({ ...recordForm, titulo: event.target.value })} />
                <label htmlFor="record-description">Descripción</label>
                <textarea id="record-description" minLength={10} required rows={3} value={recordForm.descripcion} onChange={(event) => setRecordForm({ ...recordForm, descripcion: event.target.value })} />
                <label htmlFor="record-location">Ubicación</label>
                <input id="record-location" required value={recordForm.ubicacion} onChange={(event) => setRecordForm({ ...recordForm, ubicacion: event.target.value })} />
                <label htmlFor="record-category">Área de atención</label>
                <select id="record-category" required value={recordForm.categoria_id} onChange={(event) => setRecordForm({ ...recordForm, categoria_id: event.target.value })}>
                  <option value="">Selecciona una categoría</option>
                  {categories.map((category) => <option value={category.id} key={category.id}>{category.nombre}</option>)}
                </select>
                <button className="auth-submit" type="submit" disabled={creatingRecord}>{creatingRecord ? 'Enviando…' : 'Enviar registro'}</button>
              </form>
            </section>
          </div>
          </>
        )}
      </main>
    </div>
  );
}

function getLocalDateString(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function TemporarySelectionsView({
  path,
  session,
  onLogout,
  categories,
  selections,
  navigate,
  openCategory,
  onAddToCart,
  onRemoveFromCart,
  onSetQuantity,
  onClearCart,
  onRemoveFavorite,
  onCreateReservation,
  onRemoveReservation,
}) {
  const [reservation, setReservation] = useState({
    categoryId: '',
    date: '',
    time: '',
  });
  const [reservationMessage, setReservationMessage] = useState('');
  const [reservationError, setReservationError] = useState('');
  const categoryById = new Map(categories.map((category) => [category.id, category]));
  const minimumDate = new Date();
  minimumDate.setDate(minimumDate.getDate() + 1);
  const minimumDateString = getLocalDateString(minimumDate);
  const isCart = path === '/carrito';
  const isFavorites = path === '/favoritos';
  const title = isCart ? 'Mi selección' : isFavorites ? 'Mis intereses' : 'Apartados temporales';

  function submitReservation(event) {
    event.preventDefault();
    setReservationError('');
    setReservationMessage('');

    const result = onCreateReservation({
      categoryId: Number(reservation.categoryId),
      date: reservation.date,
      time: reservation.time,
      minimumDate: minimumDateString,
    });

    if (!result.ok) {
      setReservationError(result.message);
      return;
    }

    setReservation({ categoryId: '', date: '', time: '' });
    setReservationMessage(result.message);
  }

  return (
    <div className="page-shell">
      <Header session={session} onLogout={onLogout} selections={selections} />
      <main className="temporary-page">
        <div className="temporary-heading">
          <span className="eyebrow">SELECCIONES DE ESTA SESIÓN</span>
          <h1>{title}</h1>
          <p>
            {isCart
              ? 'Organiza las áreas que te interesan antes de preparar una solicitud de orientación.'
              : isFavorites
                ? 'Guarda áreas para volver a consultarlas fácilmente.'
                : 'Elige una fecha y un horario preferido. El apartado se guarda solo en esta sesión y no confirma una cita.'}
          </p>
        </div>

        {isCart && (
          <section className="temporary-panel">
            {selections.cart.length === 0 ? (
              <div className="temporary-empty">
                <span aria-hidden="true">◇</span>
                <h2>Tu selección está vacía</h2>
                <p>Explora las áreas de atención y añade las que quieras revisar.</p>
                <a className="temporary-cta" href="/#areas">Ver áreas de atención</a>
              </div>
            ) : (
              <div className="temporary-layout">
                <div className="temporary-items">
                  {selections.cart.map((item) => {
                    const category = categoryById.get(item.categoryId);
                    return (
                      <article className="temporary-item" key={item.categoryId}>
                        <Illustration index={item.categoryId} />
                        <div className="temporary-item-copy">
                          <span className="eyebrow">ÁREA DE ATENCIÓN</span>
                          <h2>{category?.nombre || 'Área no disponible'}</h2>
                          <p>{category?.descripcion || 'No se pudo recuperar el detalle actual desde el catálogo.'}</p>
                          <div className="selection-quantity">
                            <span>Personas a orientar</span>
                            <div>
                              <button type="button" onClick={() => onSetQuantity(item.categoryId, item.quantity - 1)} disabled={item.quantity <= 1} aria-label="Reducir cantidad">−</button>
                              <output>{item.quantity}</output>
                              <button type="button" onClick={() => onSetQuantity(item.categoryId, item.quantity + 1)} disabled={item.quantity >= 5} aria-label="Aumentar cantidad">+</button>
                            </div>
                          </div>
                        </div>
                        <div className="temporary-item-actions">
                          {category && <button className="text-button" type="button" onClick={() => openCategory(category.id)}>Ver detalle</button>}
                          <button className="temporary-remove" type="button" onClick={() => onRemoveFromCart(item.categoryId)}>Quitar</button>
                        </div>
                      </article>
                    );
                  })}
                </div>
                <aside className="selection-summary">
                  <span className="eyebrow">RESUMEN TEMPORAL</span>
                  <h2>{selections.cart.reduce((total, item) => total + item.quantity, 0)} unidades · ${(selections.cart.reduce((total, item) => total + item.quantity * ORDER_UNIT_PRICE, 0)).toFixed(2)} MXN</h2>
                  <p>Tarifa de referencia de ${ORDER_UNIT_PRICE.toFixed(2)} MXN por unidad, previo al pago.</p>
                  <button
                    className="auth-submit"
                    type="button"
                    onClick={() => navigate(session ? '/mis-pedidos' : '/login')}
                  >
                    {session ? 'Confirmar pedido' : 'Inicia sesión para pedir'} <span aria-hidden="true">→</span>
                  </button>
                  <button className="text-button clear-selection" type="button" onClick={() => navigate('/apartados')}>Preparar apartado temporal</button>
                  <button className="text-button clear-selection" type="button" onClick={onClearCart}>Vaciar selección</button>
                </aside>
              </div>
            )}
          </section>
        )}

        {isFavorites && (
          <section className="temporary-panel">
            {selections.favorites.length === 0 ? (
              <div className="temporary-empty">
                <span aria-hidden="true">♡</span>
                <h2>Aún no guardas áreas</h2>
                <p>Usa el corazón del catálogo para agregar un área a tus intereses.</p>
                <a className="temporary-cta" href="/#areas">Explorar catálogo</a>
              </div>
            ) : (
              <div className="favorite-grid">
                {selections.favorites.map((favorite, index) => {
                  const category = categoryById.get(favorite.categoryId);
                  return (
                    <article className="favorite-item" key={favorite.categoryId}>
                      <Illustration index={index} />
                      <span className="eyebrow">GUARDADO EN ESTA SESIÓN</span>
                      <h2>{category?.nombre || 'Área no disponible'}</h2>
                      <p>{category?.descripcion || 'No se pudo recuperar el detalle actual desde el catálogo.'}</p>
                      <div className="favorite-actions">
                        {category && <button type="button" onClick={() => openCategory(category.id)}>Ver detalle</button>}
                        <button type="button" onClick={() => onAddToCart(favorite.categoryId)}>Añadir a mi selección</button>
                        <button className="favorite-remove" type="button" onClick={() => onRemoveFavorite(favorite.categoryId)}>Quitar</button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {!isCart && !isFavorites && (
          <>
            <section className="temporary-panel reservation-panel">
              <span className="eyebrow">SOLICITUD NO CONFIRMADA</span>
              <h2>Proponer horario de orientación</h2>
              <p>El catálogo no ofrece disponibilidad de agenda. Esta preferencia se guarda en la sesión y no genera una cita real.</p>
              {reservationError && <p className="form-error" role="alert">{reservationError}</p>}
              {reservationMessage && <p className="form-notice" role="status">{reservationMessage}</p>}
              <form className="reservation-form" onSubmit={submitReservation}>
                <label htmlFor="reservation-category">Área de atención</label>
                <select
                  id="reservation-category"
                  required
                  value={reservation.categoryId}
                  onChange={(event) => setReservation({ ...reservation, categoryId: event.target.value })}
                >
                  <option value="">Selecciona un área</option>
                  {categories.map((category) => <option value={category.id} key={category.id}>{category.nombre}</option>)}
                </select>
                <label htmlFor="reservation-date">Fecha preferida</label>
                <input
                  id="reservation-date"
                  type="date"
                  min={minimumDateString}
                  required
                  value={reservation.date}
                  onChange={(event) => setReservation({ ...reservation, date: event.target.value })}
                />
                <label htmlFor="reservation-time">Horario preferido</label>
                <select
                  id="reservation-time"
                  required
                  value={reservation.time}
                  onChange={(event) => setReservation({ ...reservation, time: event.target.value })}
                >
                  <option value="">Selecciona un horario</option>
                  {ORIENTATION_TIMES.map((time) => <option value={time} key={time}>{time}</option>)}
                </select>
                <button className="auth-submit" type="submit">Guardar apartado temporal</button>
              </form>
              <button
                className="text-button reservation-auth-link"
                type="button"
                onClick={() => navigate(session ? '/mis-apartados' : '/login')}
              >
                {session ? 'Administrar mis apartados en la API →' : 'Inicia sesión para guardar apartados en tu cuenta →'}
              </button>
              <button
                className="text-button reservation-auth-link"
                type="button"
                onClick={() => navigate(session ? '/mis-reservaciones' : '/login')}
              >
                {session ? 'Convertir una preferencia en reservación →' : 'Inicia sesión para enviar una reservación →'}
              </button>
            </section>

            <section className="temporary-panel reservation-list-panel">
              <div className="section-heading">
                <div><span className="eyebrow">GUARDADOS EN ESTA SESIÓN</span><h2>Mis apartados</h2></div>
                <span className="count-badge">{selections.reservations.length} temporales</span>
              </div>
              {selections.reservations.length === 0 ? (
                <p className="account-muted">Todavía no tienes horarios preferidos guardados.</p>
              ) : (
                <div className="reservation-list">
                  {selections.reservations.map((item) => (
                    <article className="reservation-item" key={item.id}>
                      <div>
                        <span className="eyebrow">PREFERENCIA · NO CONFIRMADA</span>
                        <h3>{categoryById.get(item.categoryId)?.nombre || 'Área no disponible'}</h3>
                        <p>{new Date(`${item.date}T00:00:00`).toLocaleDateString('es-MX')} · {item.time}</p>
                      </div>
                      <button className="temporary-remove" type="button" onClick={() => onRemoveReservation(item.id)}>Eliminar</button>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>
      <footer className="footer temporary-footer">
        <a className="brand" href="/"><span className="brand-mark">o</span><span>observatorio<span className="brand-dot">.</span></span></a>
        <span>La selección temporal se guarda en esta pestaña.</span>
      </footer>
    </div>
  );
}

export default function App() {
  const [catalog, setCatalog] = useState([]);
  const [sections, setSections] = useState([]);
  const [stats, setStats] = useState(null);
  const [session, setSession] = useState(() => getClientSession());
  const [selections, setSelections] = useState(() => getTemporarySelections());
  const [path, setPath] = useState(() => window.location.pathname);
  const [authNotice, setAuthNotice] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(() => {
    const match = window.location.pathname.match(/^\/catalogo\/(\d+)\/?$/);
    return match ? Number(match[1]) : null;
  });
  const [catalogState, setCatalogState] = useState('loading');
  const [infoError, setInfoError] = useState(false);

  function updateSelections(updater) {
    setSelections((current) => {
      const next = updater(current);
      saveTemporarySelections(next);
      return next;
    });
  }

  function addToCart(categoryId) {
    if (!catalog.some((category) => category.id === categoryId)) return;
    updateSelections((current) => {
      const existing = current.cart.find((item) => item.categoryId === categoryId);
      const cart = existing
        ? current.cart.map((item) => item.categoryId === categoryId
            ? { ...item, quantity: Math.min(item.quantity + 1, 5) }
            : item)
        : [...current.cart, { categoryId, quantity: 1 }];
      return { ...current, cart };
    });
  }

  function removeFromCart(categoryId) {
    updateSelections((current) => ({
      ...current,
      cart: current.cart.filter((item) => item.categoryId !== categoryId),
    }));
  }

  function setCartQuantity(categoryId, quantity) {
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 5) return;
    updateSelections((current) => ({
      ...current,
      cart: current.cart.map((item) => item.categoryId === categoryId
        ? { ...item, quantity }
        : item),
    }));
  }

  function clearCart() {
    updateSelections((current) => ({ ...current, cart: [] }));
  }

  function toggleFavorite(categoryId) {
    if (!catalog.some((category) => category.id === categoryId)) return;
    updateSelections((current) => {
      const isFavorite = current.favorites.some((item) => item.categoryId === categoryId);
      return {
        ...current,
        favorites: isFavorite
          ? current.favorites.filter((item) => item.categoryId !== categoryId)
          : [...current.favorites, { categoryId, addedAt: new Date().toISOString() }],
      };
    });
  }

  function createReservation({ categoryId, date, time, minimumDate }) {
    if (!catalog.some((category) => category.id === categoryId)) {
      return { ok: false, message: 'Selecciona un área disponible en el catálogo.' };
    }
    if (!date || date < minimumDate) {
      return { ok: false, message: 'La fecha debe ser a partir de mañana.' };
    }
    if (!ORIENTATION_TIMES.includes(time)) {
      return { ok: false, message: 'Selecciona uno de los horarios mostrados.' };
    }
    if (selections.reservations.some((item) => (
      item.categoryId === categoryId && item.date === date && item.time === time
    ))) {
      return { ok: false, message: 'Ya guardaste esa preferencia de área, fecha y horario.' };
    }

    const newReservation = {
      id: `${Date.now()}-${categoryId}`,
      categoryId,
      date,
      time,
      createdAt: new Date().toISOString(),
      status: 'Preferencia temporal, no confirmada',
    };
    updateSelections((current) => ({
      ...current,
      reservations: [...current.reservations, newReservation],
    }));

    return { ok: true, message: 'Se guardó tu preferencia temporal; todavía no es una cita confirmada.' };
  }

  function removeReservation(id) {
    updateSelections((current) => ({
      ...current,
      reservations: current.reservations.filter((item) => item.id !== id),
    }));
  }

  function navigate(nextPath, replace = false) {
    if (window.location.pathname !== nextPath) {
      const method = replace ? 'replaceState' : 'pushState';
      window.history[method]({}, '', nextPath);
    }
    setPath(nextPath);
    setSelectedCategory(null);
  }

  useEffect(() => {
    function onPopState() {
      setPath(window.location.pathname);
      const match = window.location.pathname.match(/^\/catalogo\/(\d+)\/?$/);
      setSelectedCategory(match ? Number(match[1]) : null);
    }

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    function onSessionExpired(event) {
      clearClientSession();
      setSession(null);
      setAuthNotice(
        event.detail?.status === 403
          ? 'No tienes permiso para consultar esos datos. Inicia sesión nuevamente.'
          : 'Tu sesión venció o ya no es válida. Inicia sesión nuevamente.',
      );
      navigate('/login', true);
    }

    window.addEventListener('client:session-expired', onSessionExpired);
    return () => window.removeEventListener('client:session-expired', onSessionExpired);
  }, []);

  useEffect(() => {
    const isPrivatePath = /^\/(mi-cuenta|perfil|mis-registros|mis-pedidos|mis-apartados|mis-reservaciones|mis-pagos)(\/|$)/.test(path);
    if (isPrivatePath && !session) {
      setAuthNotice(
        hasExpiredClientToken()
          ? 'Tu sesión venció o ya no es válida. Inicia sesión nuevamente.'
          : 'Necesitas una cuenta activa e iniciar sesión para acceder a esta sección.',
      );
      navigate('/login', true);
    } else if (session && (path === '/login' || path === '/registro')) {
      navigate('/mi-cuenta', true);
    }
  }, [path, session]);

  function openCategory(id) {
    window.history.pushState({}, '', `/catalogo/${id}`);
    setSelectedCategory(id);
    setPath(`/catalogo/${id}`);
  }

  function closeCategory() {
    window.history.pushState({}, '', '/');
    setSelectedCategory(null);
    setPath('/');
  }

  async function handleAuthenticate(credentials, isRegister) {
    const response = isRegister
      ? await registerClient(credentials)
      : await loginClient(credentials);
    const newSession = saveClientSession(response.access_token, response.user, response.expires_at);
    setSession(newSession);
    setAuthNotice('');
    navigate('/mi-cuenta', true);
  }

  async function handleLogout() {
    let logoutError = '';

    try {
      await logoutClient();
    } catch (requestError) {
      logoutError = `La sesión local se cerró, pero el servidor no confirmó la revocación: ${getErrorMessage(requestError)}`;
    } finally {
      clearClientSession();
      setSession(null);
      setAuthNotice(logoutError);
      navigate('/', true);
    }
  }

  useEffect(() => {
    let active = true;
    getPublicCatalog()
      .then((categories) => {
        if (active) {
          setCatalog(categories);
          setCatalogState(categories.length ? 'ready' : 'empty');
        }
      })
      .catch(() => { if (active) setCatalogState('error'); });
    getPublicInformation()
      .then((information) => {
        if (active) {
          setSections(information.secciones || []);
          setStats(information.estadisticas || null);
        }
      })
      .catch(() => { if (active) setInfoError(true); });

    return () => { active = false; };
  }, []);

  if (path === '/login' || path === '/registro') {
    if (session) return null;

    return (
      <ClientAuthView
        mode={path === '/registro' ? 'register' : 'login'}
        onAuthenticate={handleAuthenticate}
        notice={authNotice}
      />
    );
  }

  if (/^\/(mi-cuenta|perfil|mis-registros|mis-pedidos|mis-apartados|mis-reservaciones|mis-pagos)(\/|$)/.test(path)) {
    if (!session) return null;
    return (
      <ClientAccount
        session={session}
        path={path}
        categories={catalog}
        selections={selections}
        onLogout={handleLogout}
        navigate={navigate}
        onRemoveTemporaryReservation={removeReservation}
        onSetCartQuantity={setCartQuantity}
        onRemoveFromCart={removeFromCart}
        onClearCart={clearCart}
      />
    );
  }

  if (['/carrito', '/favoritos', '/apartados'].includes(path)) {
    return (
      <TemporarySelectionsView
        path={path}
        session={session}
        onLogout={handleLogout}
        categories={catalog}
        selections={selections}
        navigate={navigate}
        openCategory={openCategory}
        onAddToCart={addToCart}
        onRemoveFromCart={removeFromCart}
        onSetQuantity={setCartQuantity}
        onClearCart={clearCart}
        onRemoveFavorite={toggleFavorite}
        onCreateReservation={createReservation}
        onRemoveReservation={removeReservation}
      />
    );
  }

  return (
    <>
      <div className="page-shell">
        <Header session={session} onLogout={handleLogout} selections={selections} />
        {authNotice && <p className="logout-notice" role="status">{authNotice}</p>}
        <main>
          <section className="hero">
            <div className="hero-copy">
              <span className="eyebrow"><i /> Un espacio para escucharte</span>
              <h1>Una comunidad<br />que <em>se cuida.</em></h1>
              <p>Conoce las áreas de atención y los recursos disponibles para acompañar a nuestra comunidad.</p>
              <a className="primary-link" href="#areas">Explorar áreas <span aria-hidden="true">↓</span></a>
            </div>
            <div className="hero-art" aria-hidden="true">
              <div className="hero-orbit hero-orbit--one" />
              <div className="hero-orbit hero-orbit--two" />
              <div className="hero-symbol">o</div>
              <span className="hero-art-label">COMUNIDAD · RESPETO · BIENESTAR</span>
            </div>
            <div className="hero-index">CUTONALÁ <span>·</span> INFORMACIÓN PÚBLICA</div>
          </section>

          <section className="intro-row" id="como-funciona">
            <div>
              <span className="eyebrow">01 / CONOCE EL PORTAL</span>
              <h2>Información clara,<br /><em>atención cercana.</em></h2>
            </div>
            <p>Este espacio te ayuda a conocer los temas que atendemos y cómo orientarte. La información de los casos personales permanece protegida.</p>
          </section>

          <section className="areas-section" id="areas">
            <div className="section-heading">
              <div>
                <span className="eyebrow">02 / DIRECTORIO</span>
                <h2>Áreas de atención</h2>
              </div>
              {stats && <span className="count-badge">{stats.categorias_activas} categorías activas</span>}
            </div>

            {catalogState === 'loading' && <LoadingCards />}
            {catalogState === 'empty' && (
              <div className="state-panel"><span>◇</span><h3>No hay categorías disponibles</h3><p>Vuelve a consultar más tarde.</p></div>
            )}
            {catalogState === 'error' && (
              <div className="state-panel state-panel--error"><span>!</span><h3>No se pudo conectar con el servicio</h3><p>Verifica que la API esté disponible e inténtalo de nuevo.</p><button className="text-button" type="button" onClick={() => window.location.reload()}>Volver a intentar</button></div>
            )}
            {catalogState === 'ready' && (
              <div className="category-grid">
                {catalog.map((category, index) => (
                  <CategoryCard
                    category={category}
                    index={index}
                    key={category.id}
                    onOpen={openCategory}
                    onAddToCart={addToCart}
                    onToggleFavorite={toggleFavorite}
                    isFavorite={selections.favorites.some((item) => item.categoryId === category.id)}
                  />
                ))}
              </div>
            )}
          </section>

          <section className="information-section">
            <div className="information-heading">
              <span className="eyebrow">03 / ACOMPAÑAMIENTO</span>
              <h2>Un buen comienzo<br /><em>es informarte.</em></h2>
              {infoError && <p className="info-error">Las secciones informativas no están disponibles en este momento.</p>}
            </div>
            <div className="information-list">
              {sections.map((section, index) => (
                <article className="information-item" id={section.id} key={section.id}>
                  <span>0{index + 1}</span>
                  <div><h3>{section.titulo}</h3><p>{section.descripcion}</p></div>
                  <span className="information-arrow" aria-hidden="true">↗</span>
                </article>
              ))}
            </div>
          </section>

          <section className="closing-callout">
            <span className="eyebrow">ESTAMOS PARA ORIENTARTE</span>
            <h2>Conocer tus opciones<br />también es cuidarte.</h2>
            <a href="mailto:atencion@cutonala.udg.mx">Solicitar orientación <span aria-hidden="true">↗</span></a>
          </section>
        </main>
        <footer className="footer">
          <a className="brand" href="/" aria-label="Observatorio, inicio"><span className="brand-mark">o</span><span>observatorio<span className="brand-dot">.</span></span></a>
          <span>Información pública · CUTonalá</span>
          <span>Privacidad y respeto para nuestra comunidad</span>
        </footer>
      </div>
      {selectedCategory !== null && (
        <DetailDialog
          categoryId={selectedCategory}
          onClose={closeCategory}
          onAddToCart={addToCart}
          onToggleFavorite={toggleFavorite}
          isFavorite={selections.favorites.some((item) => item.categoryId === selectedCategory)}
        />
      )}
    </>
  );
}
