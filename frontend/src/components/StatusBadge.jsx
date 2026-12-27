/**
 * BADGE DE STATUS
 * ---------------
 * Pequena "etiqueta" colorida com o status do pedido.
 * A cor vem da classe CSS `status-<STATUS>` (ver styles.css).
 */

import { ROTULO_STATUS } from '../services/api.js';

export default function StatusBadge({ status }) {
  return <span className={`badge badge-${status}`}>{ROTULO_STATUS[status] ?? status}</span>;
}
