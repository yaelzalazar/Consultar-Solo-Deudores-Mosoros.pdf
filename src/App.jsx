import { useEffect, useRef, useState } from 'react'
import ayudaIcon from '../img/ayuda.png'
import consultaIcon from '../img/consulta.png'
import datosIcon from '../img/datos.png'
import logoFallback from '../img/logo_registro.jpeg'

const MODAL_ANIMATION_MS = 280
const CERTIFICATE_ANIMATION_MS = 280
const API_TIMEOUT_MS = 12000
const SERVICE_ISSUE_MESSAGE = 'Estamos experimentando inconvenientes, por favor intentelo mas tarde.'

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

const logoUrl = '/asset-proxy/logo-drp.png'

function handleLogoError(event) {
  if (event.currentTarget.src !== logoFallback) {
    event.currentTarget.src = logoFallback
  }
}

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
  const params = new URLSearchParams()

  if (formData.documento.trim()) {
    params.set('dni', formData.documento.trim())
  }

  if (formData.nombres.trim()) {
    params.set('nombre', formData.nombres.trim())
  }

  if (formData.apellidos.trim()) {
    params.set('apellido', formData.apellidos.trim())
  }

  return params.toString()
}

function sanitizeInputValue(name, value) {
  if (name === 'documento') {
    return value.replace(/\D/g, '')
  }

  if (name === 'nombres' || name === 'apellidos') {
    return value.replace(/[^\p{L}\s]/gu, '')
  }

  return value
}

async function fetchApiResults(source, queryString) {
  const controller = new AbortController()
  const timeoutId = window.setTimeout(() => controller.abort(), API_TIMEOUT_MS)

  try {
    const response = await fetch(`${source.endpoint}?${queryString}`, {
      signal: controller.signal,
    })
    const data = await response.json()

    if (!response.ok) {
      throw new Error(data?.mensaje || `Error en ${source.label}`)
    }

    return {
      key: source.key,
      label: source.label,
      data,
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new Error(`Tiempo de espera agotado en ${source.label}`)
    }

    throw error
  } finally {
    window.clearTimeout(timeoutId)
  }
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

function formatDisplayDate(value) {
  if (!value) {
    return 'Sin dato'
  }

  const normalizedValue = String(value).trim()

  if (!normalizedValue) {
    return 'Sin dato'
  }

  const dateMatch = normalizedValue.match(/^(\d{2}-\d{2}-\d{4})/)

  if (dateMatch) {
    return dateMatch[1]
  }

  const isoDateMatch = normalizedValue.match(/^(\d{4})-(\d{2})-(\d{2})/)

  if (isoDateMatch) {
    const [, year, month, day] = isoDateMatch
    return `${day}-${month}-${year}`
  }

  return normalizedValue
}

function formatDisplayDateTime(value) {
  if (!value) {
    return 'Sin dato'
  }

  const normalizedValue = String(value).trim()

  if (!normalizedValue) {
    return 'Sin dato'
  }

  const fullDateTimeMatch = normalizedValue.match(/^(\d{2}-\d{2}-\d{4})(?:\s+(\d{2}:\d{2}:\d{2}))?$/)

  if (fullDateTimeMatch) {
    return fullDateTimeMatch[2]
      ? `${fullDateTimeMatch[1]} ${fullDateTimeMatch[2]}`
      : fullDateTimeMatch[1]
  }

  const isoDateTimeMatch = normalizedValue.match(
    /^(\d{4})-(\d{2})-(\d{2})(?:[T\s](\d{2}:\d{2}:\d{2}))?/,
  )

  if (isoDateTimeMatch) {
    const [, year, month, day, time] = isoDateTimeMatch
    return time ? `${day}-${month}-${year} ${time}` : `${day}-${month}-${year}`
  }

  return normalizedValue
}

function formatUppercaseText(value) {
  if (!value) {
    return 'Sin dato'
  }

  const normalizedValue = String(value).trim()
  return normalizedValue ? normalizedValue.toUpperCase() : 'Sin dato'
}

function formatPartyNameWithoutComma(value) {
  if (!value) {
    return 'Sin dato'
  }

  const normalizedValue = String(value).trim()

  if (!normalizedValue) {
    return 'Sin dato'
  }

  const parts = normalizedValue.split(',').map((part) => part.trim()).filter(Boolean)

  if (parts.length === 2) {
    return `${parts[1]} ${parts[0]}`.toUpperCase()
  }

  return normalizedValue.toUpperCase()
}

function formatMoney(value) {
  if (value === null || value === undefined || value === '') {
    return 'Sin dato'
  }

  const normalizedValue = String(value).trim()
  return normalizedValue ? `$${normalizedValue}` : 'Sin dato'
}

function buildApi1CaseFile(item) {
  const number = item.nro_expediente ? `N° : ${item.nro_expediente}` : 'Sin dato'
  const actor = item.actor?.trim()
  const debtor = formatPartyNameWithoutComma(item.deudor)
  const matter = item.sobre?.trim()

  if (!actor && !matter) {
    return number
  }

  const segments = [`Caratulados: ${actor || 'Sin dato'} c/ ${debtor}`]

  if (matter) {
    segments.push(`por ${matter}`)
  }

  return `${number} ${segments.join(' ')}`
}

function buildApi2CaseFile(item) {
  const number = item.numeroExpediente ? `N° : ${item.numeroExpediente}` : 'Sin dato'
  const claimant = [item.apellidoDemandante, item.nombreDemandante]
    .filter(Boolean)
    .join(', ')
    .trim()
  const debtor = [item.apellidoDeudor, item.nombreDeudor]
    .filter(Boolean)
    .join(', ')
    .trim()
  const matter = item.motivo?.trim()

  if (!claimant && !matter) {
    return number
  }

  const segments = [`Caratulados: ${formatUppercaseText(claimant)} c/ ${formatUppercaseText(debtor)}`]

  if (matter) {
    segments.push(`por ${formatUppercaseText(matter)}`)
  }

  return `${number} ${segments.join(' ')}`
}

function getVisualizationRecords(results) {
  return results.flatMap((result) => {
    const content = Array.isArray(result.data?.contenido) ? result.data.contenido : []

    if (result.key === 'api1') {
      return content.map((item) => ({
        key: `api1-${item.id ?? item.registro ?? Math.random()}`,
        tribunal: [item.juzgado?.trim(), item.provincia?.trim()].filter(Boolean).join(' - ') || 'Sin dato',
        identityDocument: item.dni?.trim() || 'Sin dato',
        debtor: formatUppercaseText(item.deudor),
        caseFile: buildApi1CaseFile(item),
        startDate: formatDisplayDateTime(
          item.altaCompleta ||
            item.fechaAltaCompleta ||
            item.alta ||
            item.fechaAlta ||
            item.fecha_alta ||
            item.fechaAltaRegistro ||
            item.fechaRegistro,
        ),
        debtAmount: formatMoney(item.monto || item.montoAdeudado || item.importeAdeudado),
      }))
    }

    return content.map((item) => ({
      key: `api2-${item.id ?? item.registro ?? Math.random()}`,
      tribunal: [item.tribunal?.trim(), item.provincia?.trim()].filter(Boolean).join(' - ') || 'Sin dato',
      identityDocument: item.dniDeudor?.trim() || 'Sin dato',
      debtor: formatUppercaseText(
        [item.apellidoDeudor, item.nombreDeudor].filter(Boolean).join(', '),
      ),
      caseFile: buildApi2CaseFile(item),
      startDate: formatDisplayDateTime(
        item.altaCompleta ||
          item.fechaAltaCompleta ||
          item.alta ||
          item.fechaAlta ||
          item.fecha_alta ||
          item.fechaAltaRegistro ||
          item.fechaRegistro,
      ),
      debtAmount: formatMoney(item.monto || item.montoAdeudado || item.importeAdeudado),
    }))
  })
}

function getConsultationDate(results) {
  const localApiDate = results.find((result) => result.key === 'api2' && result.data?.fechaHoraConsulta)
    ?.data?.fechaHoraConsulta

  if (localApiDate) {
    return localApiDate
  }

  const fallbackDate = results.find((result) => result.data?.fechaHoraConsulta)?.data?.fechaHoraConsulta
  return fallbackDate || 'Sin dato'
}

function getApiErrorMessage(source, reason) {
  if (reason instanceof Error && reason.message) {
    return `${source.label}: ${reason.message}`
  }

  return `${source.label}: no se pudo consultar esta API.`
}

function isSearchCriteriaValid(formData) {
  const hasDocument = formData.documento.trim() !== ''
  const hasNames = formData.nombres.trim() !== ''
  const hasLastNames = formData.apellidos.trim() !== ''

  return hasDocument || (hasNames && hasLastNames)
}

function getVisualizationData(resultModal) {
  if (!resultModal) {
    return null
  }

  return {
    dni: resultModal.dni,
    consultationDate: getConsultationDate(resultModal.responses),
    summaryState: getSummaryState(resultModal.responses),
    records: getVisualizationRecords(resultModal.responses),
  }
}

function getResultDocument(resultModal) {
  if (!resultModal) {
    return ''
  }

  if (resultModal.dni?.trim()) {
    return resultModal.dni.trim()
  }

  for (const response of resultModal.responses) {
    const content = Array.isArray(response.data?.contenido) ? response.data.contenido : []

    for (const item of content) {
      const recoveredDni = response.key === 'api1' ? item.dni : item.dniDeudor

      if (recoveredDni) {
        return String(recoveredDni).trim()
      }
    }
  }

  return ''
}

async function waitForImages(container) {
  const images = Array.from(container.querySelectorAll('img'))

  await Promise.all(
    images.map((image) => {
      if (image.complete) {
        return Promise.resolve()
      }

      return new Promise((resolve) => {
        const finalize = () => resolve()

        image.addEventListener('load', finalize, { once: true })
        image.addEventListener('error', finalize, { once: true })
      })
    }),
  )
}

function CertificateDocument({ data, variant = 'screen' }) {
  if (!data) {
    return null
  }

  return (
    <article className={`certificate-paper${variant === 'pdf' ? ' certificate-paper--pdf' : ''}`}>
      <header className="certificate-header">
        <img
          src={logoUrl}
          alt="Poder Judicial Mendoza"
          className="certificate-logo"
          onError={handleLogoError}
        />
      </header>

      <h2 className="certificate-title">DEUDORES ALIMENTARIOS MOROSOS</h2>

      <p className="certificate-intro">
        Por la presente se deja constancia que el documento
        <strong> {data.dni}, </strong>
        <strong>{data.summaryState.toUpperCase()}</strong>
        {' '}
        {data.summaryState === 'Si'
          ? 'se encuentra inscripto en el'
          : 'no se encuentra inscripto en el'}
        <strong>
          {' '}Registro de Deudores Alimentarios Morosos (Re.D.A.M.) de la Provincia de Mendoza
        </strong>
        .
      </p>

      <p className="certificate-legal">
        conforme lo establecido por la Ley 6.879 del 26 de febrero de 2001 modificada por la Ley 8.326 del 27 de Julio de 2011 y Acordada 24.325 del 19 de Junio de 2012 de la Suprema Corte de Justicia de la Provincia.
      </p>

      {data.records.length > 0 ? (
        <>
          <div className="certificate-meta">
            <h3>Registros Encontrados</h3>
            <p>Consulta realizada el: {data.consultationDate}</p>
          </div>

          <div className="certificate-records">
            {data.records.map((record, index) => (
              <div className="certificate-record-card" key={`${record.key}-${index}`}>
                <div className="certificate-record-card__row">
                  <span className="certificate-record-card__label">Tribunal:</span>
                  <span className="certificate-record-card__value">{record.tribunal}</span>
                </div>

                <div className="certificate-record-card__row">
                  <span className="certificate-record-card__label">Doc. Identidad:</span>
                  <span className="certificate-record-card__value">{record.identityDocument}</span>
                </div>

                <div className="certificate-record-card__row">
                  <span className="certificate-record-card__label">Deudor:</span>
                  <span className="certificate-record-card__value">{record.debtor}</span>
                </div>

                <div className="certificate-record-card__row">
                  <span className="certificate-record-card__label">Expediente:</span>
                  <span className="certificate-record-card__value">{record.caseFile}</span>
                </div>

                <div className="certificate-record-card__row">
                  <span className="certificate-record-card__label">Fecha de Alta:</span>
                  <span className="certificate-record-card__value">{record.startDate}</span>
                </div>

                <div className="certificate-record-card__row">
                  <span className="certificate-record-card__label">Monto Adeudado:</span>
                  <span className="certificate-record-card__value">{record.debtAmount}</span>
                </div>
              </div>
            ))}
          </div>
        </>
      ) : (
        <p className="certificate-consultation-date">
          Consulta realizada el: {data.consultationDate}
        </p>
      )}
    </article>
  )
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
  const [visualizationModal, setVisualizationModal] = useState(null)
  const [isClosingVisualizationModal, setIsClosingVisualizationModal] = useState(false)
  const [isDownloading, setIsDownloading] = useState(false)
  const [noticeModal, setNoticeModal] = useState(null)
  const closeTimeoutRef = useRef(null)
  const certificateCloseTimeoutRef = useRef(null)
  const downloadCertificateRef = useRef(null)

  const isSearchValid = isSearchCriteriaValid(formData)

  useEffect(() => {
    return () => {
      if (closeTimeoutRef.current) {
        clearTimeout(closeTimeoutRef.current)
      }

      if (certificateCloseTimeoutRef.current) {
        clearTimeout(certificateCloseTimeoutRef.current)
      }
    }
  }, [])

  const handleChange = (event) => {
    const { name, value } = event.target
    const sanitizedValue = sanitizeInputValue(name, value)

    setFormData((current) => ({
      ...current,
      [name]: sanitizedValue,
    }))

    if (showError) {
      setShowError(false)
    }
  }

  const handleCloseNoticeModal = () => {
    setNoticeModal(null)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (!isSearchValid) {
      setShowError(true)
      return
    }

    setShowError(false)
    setIsSearching(true)

    try {
      const queryString = buildQueryString(formData)
      const settledResponses = await Promise.allSettled(
        apiSources.map((source) => fetchApiResults(source, queryString)),
      )

      const responses = settledResponses
        .filter((result) => result.status === 'fulfilled')
        .map((result) => result.value)

      const apiErrors = settledResponses
        .map((result, index) => {
          if (result.status === 'rejected') {
            return getApiErrorMessage(apiSources[index], result.reason)
          }

          return null
        })
        .filter(Boolean)

      if (!responses.length) {
        throw new Error(apiErrors.join('\n') || 'No se pudo consultar ninguna API.')
      }

      if (closeTimeoutRef.current) {
        clearTimeout(closeTimeoutRef.current)
        closeTimeoutRef.current = null
      }

      if (certificateCloseTimeoutRef.current) {
        clearTimeout(certificateCloseTimeoutRef.current)
        certificateCloseTimeoutRef.current = null
      }

      setIsClosingResultModal(false)
      setIsClosingVisualizationModal(false)
      setVisualizationModal(null)
      setNoticeModal(null)
      setResultModal({
        dni: formData.documento.trim(),
        responses,
        apiErrors,
      })
    } catch (error) {
      setNoticeModal({
        title: 'Atención',
        message: SERVICE_ISSUE_MESSAGE,
      })
    } finally {
      setIsSearching(false)
    }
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

  const handleOpenVisualization = () => {
    if (!resultModal) {
      return
    }

    const visualizationData = getVisualizationData(resultModal)

    if (certificateCloseTimeoutRef.current) {
      clearTimeout(certificateCloseTimeoutRef.current)
      certificateCloseTimeoutRef.current = null
    }

    setIsClosingVisualizationModal(false)
    setVisualizationModal(visualizationData)
  }

  const handleCloseVisualization = () => {
    if (!visualizationModal || isClosingVisualizationModal) {
      return
    }

    setIsClosingVisualizationModal(true)

    certificateCloseTimeoutRef.current = setTimeout(() => {
      setVisualizationModal(null)
      setIsClosingVisualizationModal(false)
      certificateCloseTimeoutRef.current = null
    }, CERTIFICATE_ANIMATION_MS)
  }

  const handleDownloadCertificate = async () => {
    if (!downloadCertificateRef.current || !resultModal || isDownloading) {
      return
    }

    try {
      setIsDownloading(true)
      await waitForImages(downloadCertificateRef.current)
      const { default: html2pdf } = await import('html2pdf.js')
      const exportWidth = downloadCertificateRef.current.scrollWidth
      const exportHeight = downloadCertificateRef.current.scrollHeight

      const exporter = html2pdf()
        .set({
          margin: [6, 6, 6, 6],
          filename: 'Certificado de Deudores Alimentarios Morosos.pdf',
          image: { type: 'jpeg', quality: 0.98 },
          html2canvas: {
            scale: 2,
            useCORS: true,
            backgroundColor: '#ffffff',
            width: exportWidth,
            windowWidth: exportWidth,
            height: exportHeight,
            windowHeight: exportHeight,
            scrollX: 0,
            scrollY: 0,
          },
          jsPDF: {
            unit: 'mm',
            format: 'a4',
            orientation: 'portrait',
          },
          pagebreak: { mode: ['avoid-all', 'css'] },
        })
        .from(downloadCertificateRef.current)

      await exporter.save()
    } catch (error) {
      setNoticeModal({
        title: 'Atención',
        message: 'No se pudo descargar el certificado en PDF. Intente nuevamente.',
      })
    } finally {
      setIsDownloading(false)
    }
  }

  const summaryState = resultModal ? getSummaryState(resultModal.responses) : 'No'
  const apisWithResults = resultModal ? getApisWithResultsCount(resultModal.responses) : 0
  const canVisualize = Boolean(resultModal)
  const hasApiWarnings = resultModal ? resultModal.apiErrors.length > 0 : false
  const downloadVisualizationData = getVisualizationData(resultModal)
  const resultDocument = getResultDocument(resultModal)

  return (
    <div className={`app-shell${resultModal ? ' app-shell--modal-open' : ''}`}>
      <header className="topbar">
        <img
          src={logoUrl}
          alt="Poder Judicial Mendoza"
          className="brand-logo"
          onError={handleLogoError}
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
                inputMode="numeric"
                aria-invalid={showError && !isSearchValid}
                className={showError && !isSearchValid ? 'input-error' : ''}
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
                autoCapitalize="words"
                aria-invalid={showError && !isSearchValid}
                className={showError && !isSearchValid ? 'input-error' : ''}
              />
            </label>

            <label>
              <span>Apellidos:</span>
              <input
                type="text"
                name="apellidos"
                value={formData.apellidos}
                onChange={handleChange}
                autoCapitalize="words"
                aria-invalid={showError && !isSearchValid}
                className={showError && !isSearchValid ? 'input-error' : ''}
              />
            </label>

            {showError ? (
              <p className="form-message" role="alert">
                Debe completar Documento, o Nombres y Apellidos, o los 3 campos para realizar la busqueda.
              </p>
            ) : null}

            <div className="actions">
              <button
                type="submit"
                className="primary-button"
                disabled={!isSearchValid || isSearching}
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

          <div className="result-stack">
            <section className="result-modal" aria-modal="true" role="dialog">
              <div className="result-modal__header">
                <div>
                  <h3>Resultado de la consulta</h3>
                  <p>
                    {apisWithResults > 0
                      ? 'Se encontraron coincidencias.'
                      : 'No se encontraron coincidencias.'}
                  </p>
                  {hasApiWarnings ? (
                    <p className="result-warning">
                      {resultModal.apiErrors.join(' ')}
                    </p>
                  ) : null}
                </div>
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
                    <span>{resultDocument}</span>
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
                        onClick={handleOpenVisualization}
                        aria-label="Visualizar constancia"
                        disabled={!canVisualize}
                      >
                        <EyeIcon />
                      </button>

                      <button
                        type="button"
                        className="icon-button icon-button--filled"
                        aria-label="Descargar respuesta"
                        onClick={handleDownloadCertificate}
                        disabled={isDownloading}
                        title={
                          isDownloading
                            ? 'Descargando certificado...'
                            : 'Descargar certificado en PDF'
                        }
                      >
                        <DownloadIcon />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <div className="result-footer">
              <button
                type="button"
                className="result-close"
                onClick={handleCloseResultModal}
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {visualizationModal ? (
        <div
          className={`certificate-layer${
            isClosingVisualizationModal ? ' certificate-layer--closing' : ''
          }`}
        >
          <div className="certificate-backdrop" onClick={handleCloseVisualization} />

          <section className="certificate-modal" aria-modal="true" role="dialog">
            <CertificateDocument data={visualizationModal} />

            <div className="certificate-footer">
              <button
                type="button"
                className="certificate-close"
                onClick={handleCloseVisualization}
              >
                Cerrar
              </button>
            </div>
          </section>
        </div>
      ) : null}

      {downloadVisualizationData ? (
        <div className="pdf-capture-shell" aria-hidden="true">
          <div className="pdf-capture-frame" ref={downloadCertificateRef}>
            <CertificateDocument data={downloadVisualizationData} variant="pdf" />
          </div>
        </div>
      ) : null}

      {noticeModal ? (
        <div className="notice-layer" role="alertdialog" aria-modal="true" aria-labelledby="notice-title">
          <div className="notice-backdrop" onClick={handleCloseNoticeModal} />

          <section className="notice-modal">
            <h3 id="notice-title">{noticeModal.title}</h3>
            <p>{noticeModal.message}</p>

            <div className="notice-actions">
              <button type="button" className="notice-close" onClick={handleCloseNoticeModal}>
                Aceptar
              </button>
            </div>
          </section>
        </div>
      ) : null}
    </div>
  )
}

export default App
