import { useEffect, useRef, useState } from 'react'
import ayudaIcon from '../img/ayuda.png'
import consultaIcon from '../img/consulta.png'
import datosIcon from '../img/datos.png'

const MODAL_ANIMATION_MS = 280

const officeCards = [
  {
    icon: consultaIcon,
    title: 'Consultar deudores alimentarios',
    content:
      'La consulta a la Base de Datos del Registro de Deudores Alimentarios Morosos es libre y de acceso gratuito Ley 8326.',
  },
  {
    icon: ayudaIcon,
    title: 'Normativa',
    content: [
      'Ley 6897. 26 de febrero del 2001',
      'Ley 8326. 27 de julio de 2011',
      'Acordada 24.325. 19 de junio de 2012',
    ],
  },
]

const apiSources = [
  {
    key: 'api1',
    label: 'API 1',
    endpoint: '/api/redam-gateway/gateway/api/v1/redam/deudores/detalles-completo',
  },
  {
    key: 'api2',
    label: 'API 2',
    endpoint: '/api/redam-local/api/v1/registro-redam',
  },
]

function EyeIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <circle
        cx="12"
        cy="12"
        r="3.2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      />
    </svg>
  )
}

function DownloadIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 3v10m0 0 4-4m-4 4-4-4M5 17v3h14v-3"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.9"
      />
    </svg>
  )
}

function buildQueryString(formData) {
  const params = new URLSearchParams({
    dni: formData.documento.trim(),
    nombre: formData.nombres.trim(),
    apellido: formData.apellidos.trim(),
  })

  return params.toString()
}

async function fetchApiResults(source, queryString) {
  const response = await fetch(`${source.endpoint}?${queryString}`)
  const data = await response.json()

  if (!response.ok) {
    throw new Error(data?.mensaje || `Error en ${source.label}`)
  }

  return {
    label: source.label,
    data,
  }
}

function buildResultsMessage(results) {
  return results
    .map((result) => `${result.label}:\n${JSON.stringify(result.data, null, 2)}`)
    .join('\n\n')
}

function getSummaryState(results) {
  const hasDebtor = results.some((result) => {
    return result.data?.flag === true && Array.isArray(result.data?.contenido) && result.data.contenido.length > 0
  })

  return hasDebtor ? 'Si' : 'No'
}

function getApisWithResultsCount(results) {
  return results.filter((result) => {
    return result.data?.flag === true && Array.isArray(result.data?.contenido) && result.data.contenido.length > 0
  }).length
}

function App() {
  const [formData, setFormData] = useState({
    documento: '',
    nombres: '',
    apellidos: '',
  })
  const [showError, setShowError] = useState(false)
  const [isSearching, setIsSearching] = useState(false)
  const [resultModal, setResultModal] = useState(null)
  const [isClosingResultModal, setIsClosingResultModal] = useState(false)
  const closeTimeoutRef = useRef(null)

  const isFormComplete = Object.values(formData).every((value) => value.trim() !== '')

  useEffect(() => {
    return () => {
      if (closeTimeoutRef.current) {
        clearTimeout(closeTimeoutRef.current)
      }
    }
  }, [])

  const handleChange = (event) => {
    const { name, value } = event.target

    setFormData((current) => ({
      ...current,
      [name]: value,
    }))

    if (showError) {
      setShowError(false)
    }
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (!isFormComplete) {
      setShowError(true)
      return
    }

    setShowError(false)
    setIsSearching(true)

    try {
      const queryString = buildQueryString(formData)
      const responses = await Promise.all(apiSources.map((source) => fetchApiResults(source, queryString)))

      if (closeTimeoutRef.current) {
        clearTimeout(closeTimeoutRef.current)
        closeTimeoutRef.current = null
      }

      setIsClosingResultModal(false)
      setResultModal({
        dni: formData.documento.trim(),
        responses,
      })
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'Ocurrio un error al consultar las APIs.')
    } finally {
      setIsSearching(false)
    }
  }

  const handleShowRawResults = () => {
    if (!resultModal) {
      return
    }

    window.alert(buildResultsMessage(resultModal.responses))
  }

  const handleCloseResultModal = () => {
    if (!resultModal || isClosingResultModal) {
      return
    }

    setIsClosingResultModal(true)

    closeTimeoutRef.current = setTimeout(() => {
      setResultModal(null)
      setIsClosingResultModal(false)
      closeTimeoutRef.current = null
    }, MODAL_ANIMATION_MS)
  }

  const summaryState = resultModal ? getSummaryState(resultModal.responses) : 'No'
  const apisWithResults = resultModal ? getApisWithResultsCount(resultModal.responses) : 0

  return (
    <div className={`app-shell${resultModal ? ' app-shell--modal-open' : ''}`}>
      <header className="topbar">
        <img
          src="https://rpd-testing.jus.mendoza.gov.ar/vub/pres/imagenes/logo-drp.png"
          alt="Poder Judicial Mendoza"
          className="brand-logo"
        />
      </header>

      <main className="page-content">
        <section className="hero">
          <div className="office-grid">
            {officeCards.map((card) => (
              <article className="info-card" key={card.title}>
                <img src={card.icon} alt="" className="card-icon" />
                <h2>{card.title}</h2>

                {Array.isArray(card.content) ? (
                  <ul>
                    {card.content.map((line) => (
                      <li key={line}>- {line}</li>
                    ))}
                  </ul>
                ) : (
                  <p>{card.content}</p>
                )}
              </article>
            ))}
          </div>
        </section>

        <section className="search-panel">
          <div className="search-title">
            <img src={datosIcon} alt="" className="search-icon" />
            <span>Buscar por Documento / Nombre y Apellido</span>
          </div>

          <form className="search-form" onSubmit={handleSubmit} noValidate>
            <label>
              <span>Documento:</span>
              <input
                type="text"
                name="documento"
                value={formData.documento}
                onChange={handleChange}
                aria-invalid={showError && formData.documento.trim() === ''}
                className={showError && formData.documento.trim() === '' ? 'input-error' : ''}
                required
              />
            </label>

            <label>
              <span>Nombres:</span>
              <input
                type="text"
                name="nombres"
                value={formData.nombres}
                onChange={handleChange}
                aria-invalid={showError && formData.nombres.trim() === ''}
                className={showError && formData.nombres.trim() === '' ? 'input-error' : ''}
                required
              />
            </label>

            <label>
              <span>Apellidos:</span>
              <input
                type="text"
                name="apellidos"
                value={formData.apellidos}
                onChange={handleChange}
                aria-invalid={showError && formData.apellidos.trim() === ''}
                className={showError && formData.apellidos.trim() === '' ? 'input-error' : ''}
                required
              />
            </label>

            {showError ? (
              <p className="form-message" role="alert">
                Debe completar los 3 campos para realizar la busqueda.
              </p>
            ) : null}

            <div className="actions">
              <button
                type="submit"
                className="primary-button"
                disabled={!isFormComplete || isSearching}
              >
                {isSearching ? 'Buscando...' : 'Buscar'}
              </button>
            </div>
          </form>
        </section>
      </main>

      {resultModal ? (
        <div className={`result-layer${isClosingResultModal ? ' result-layer--closing' : ''}`}>
          <div className="result-backdrop" onClick={handleCloseResultModal} />

          <section className="result-modal" aria-modal="true" role="dialog">
            <div className="result-modal__header">
              <div>
                <h3>Resultado de la consulta</h3>
                <p>
                  {apisWithResults > 0
                    ? 'Se encontraron coincidencias.'
                    : 'No se encontraron coincidencias.'}
                </p>
              </div>

              <button
                type="button"
                className="result-close"
                onClick={handleCloseResultModal}
              >
                Cerrar
              </button>
            </div>

            <div className="result-table">
              <div className="result-table__head">
                <span className="result-table__dni-column">DNI</span>
                <span className="result-table__cell-center result-table__deudor-column">Es Deudor?</span>
                <span className="result-table__cell-center">Visualizar/Descargar</span>
              </div>

              <div className="result-table__row">
                <div className="result-table__row-cell result-table__dni-column">
                  <span className="result-table__mobile-label">DNI</span>
                  <span>{resultModal.dni}</span>
                </div>

                <div className="result-table__row-cell result-table__cell-center result-table__deudor-column">
                  <span className="result-table__mobile-label">Es Deudor?</span>
                  <span
                    className={`status-pill${
                      summaryState === 'Si' ? ' status-pill--positive' : ''
                    }`}
                  >
                    {summaryState}
                  </span>
                </div>

                <div className="result-table__row-cell result-table__cell-center">
                  <span className="result-table__mobile-label">Visualizar/Descargar</span>
                  <div className="result-actions">
                    <button
                      type="button"
                      className="icon-button icon-button--ghost"
                      onClick={handleShowRawResults}
                      aria-label="Ver respuesta JSON"
                    >
                      <EyeIcon />
                    </button>

                    <button
                      type="button"
                      className="icon-button icon-button--filled"
                      aria-label="Descargar respuesta"
                      disabled
                      title="La descarga la agregamos en el siguiente paso"
                    >
                      <DownloadIcon />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      ) : null}
    </div>
  )
}

export default App
