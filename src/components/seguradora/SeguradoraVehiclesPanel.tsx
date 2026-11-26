import { useState, type FormEvent } from 'react';
import { Loader2, Pencil, Play, Plus, Tractor, Trash2, Truck, X } from 'lucide-react';
import {
  SEGURADORA_VEHICLE_MODELS_3D,
  SEGURADORA_VEHICLE_TYPES,
  defaultModel3dFor,
  validateSeguradoraVehicle,
  checkSeguradoraVehicleModel,
  type SeguradoraVehicle,
  type SeguradoraVehicleModel3dId,
  type SeguradoraVehicleType,
} from '../../../shared/seguradora-vehicles.js';
import { createSeguradoraVehicle, deleteSeguradoraVehicle, updateSeguradoraVehicle, SeguradoraVehicleRequestError } from '@/lib/seguradora-vehicles-client';

interface SeguradoraVehiclesPanelProps {
  vehicles: SeguradoraVehicle[];
  loading: boolean;
  error: string | null;
  activeId: string;
  onSaved: (vehicle: SeguradoraVehicle) => void;
  onDeleted: (vehicle: SeguradoraVehicle) => void;
  onUse: (vehicle: SeguradoraVehicle) => void;
}

type Draft = Pick<SeguradoraVehicle, 'id' | 'veiculo' | 'placa' | 'modelo' | 'modelo3d'> & { dispositivo: string };

const EMPTY_DRAFT: Draft = { id: '', veiculo: 'Trator', placa: '', modelo: '', modelo3d: 'trator-max', dispositivo: '' };
const MODEL_OPTIONS = Object.values(SEGURADORA_VEHICLE_MODELS_3D);

export function SeguradoraVehicleIcon({ veiculo }: { veiculo: SeguradoraVehicleType }) {
  return veiculo === 'Trator' ? <Tractor aria-hidden="true" /> : <Truck aria-hidden="true" />;
}

/** Cadastro de veículos da conta: lista, cria, edita, exclui e escolhe o que vai pro simulador. */
export default function SeguradoraVehiclesPanel({ vehicles, loading, error, activeId, onSaved, onDeleted, onUse }: SeguradoraVehiclesPanelProps) {
  const [editing, setEditing] = useState<{ mode: 'create' | 'edit'; draft: Draft } | null>(null);
  const [fieldError, setFieldError] = useState<{ field: string; message: string } | null>(null);
  const [saving, setSaving] = useState(false);
  // Exclusão em dois passos, no próprio card: o primeiro clique só pede confirmação.
  const [confirmingId, setConfirmingId] = useState('');
  const [deletingId, setDeletingId] = useState('');
  const [deleteError, setDeleteError] = useState<{ id: string; message: string } | null>(null);

  async function remove(vehicle: SeguradoraVehicle) {
    if (deletingId) return;
    setDeletingId(vehicle.id);
    setDeleteError(null);
    try {
      await deleteSeguradoraVehicle(vehicle.id);
      setConfirmingId('');
      if (editing?.draft.id === vehicle.id) setEditing(null);
      onDeleted(vehicle);
    } catch (err) {
      setDeleteError({ id: vehicle.id, message: err instanceof Error ? err.message : 'Não foi possível excluir o veículo.' });
    } finally {
      setDeletingId('');
    }
  }

  function open(mode: 'create' | 'edit', vehicle?: SeguradoraVehicle) {
    setFieldError(null);
    setEditing({
      mode,
      draft: vehicle
        ? { id: vehicle.id, veiculo: vehicle.veiculo, placa: vehicle.placa, modelo: vehicle.modelo, modelo3d: vehicle.modelo3d, dispositivo: vehicle.dispositivo ?? '' }
        : { ...EMPTY_DRAFT },
    });
  }

  function patch(changes: Partial<Draft>) {
    setEditing((current) => (current ? { ...current, draft: { ...current.draft, ...changes } } : current));
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!editing || saving) return;
    // A mesma validação do servidor roda antes, pra apontar o campo sem ida e volta.
    const checked = validateSeguradoraVehicle(editing.draft);
    const model = checked.ok ? checkSeguradoraVehicleModel(editing.draft) : checked;
    if (!model.ok) { setFieldError({ field: model.field, message: model.message }); return; }
    setSaving(true);
    setFieldError(null);
    try {
      const { id, ...changes } = editing.draft;
      const saved = editing.mode === 'create'
        ? await createSeguradoraVehicle(editing.draft)
        : await updateSeguradoraVehicle(id, changes);
      onSaved(saved);
      setEditing(null);
    } catch (err) {
      setFieldError({
        field: err instanceof SeguradoraVehicleRequestError ? err.field || '' : '',
        message: err instanceof Error ? err.message : 'Não foi possível salvar o veículo.',
      });
    } finally {
      setSaving(false);
    }
  }

  const draft = editing?.draft;
  const invalid = (field: string) => (fieldError?.field === field ? true : undefined);

  return (
    <section className="seguradora-vehicles" aria-labelledby="seguradora-vehicles-title">
      <header className="seguradora-vehicles-head">
        <div>
          <h2 id="seguradora-vehicles-title">Veículos</h2>
          <p>Cadastro da sua conta. O veículo escolhido decide o modelo 3D e os cases do simulador.</p>
        </div>
        <button type="button" className="seguradora-vehicles-add" onClick={() => open('create')} disabled={loading}>
          <Plus aria-hidden="true" /> Novo veículo
        </button>
      </header>

      {error && <p className="seguradora-vehicles-error" role="alert">{error}</p>}
      {loading ? (
        <p className="seguradora-vehicles-loading" role="status"><Loader2 className="animate-spin" aria-hidden="true" /> Carregando veículos…</p>
      ) : (
        <ul className="seguradora-vehicles-list">
          {vehicles.map((vehicle) => (
            <li key={vehicle.id} data-active={vehicle.id === activeId || undefined}>
              <div className="seguradora-vehicles-card-title">
                <SeguradoraVehicleIcon veiculo={vehicle.veiculo} />
                <strong>{vehicle.modelo}</strong>
                {vehicle.exemplo && <span className="seguradora-vehicles-badge">exemplo</span>}
                {vehicle.id === activeId && <span className="seguradora-vehicles-badge" data-tone="active">no simulador</span>}
              </div>
              <dl>
                <div><dt>ID</dt><dd>{vehicle.id}</dd></div>
                <div><dt>Veículo</dt><dd>{vehicle.veiculo}</dd></div>
                <div><dt>Placa</dt><dd>{vehicle.placa}</dd></div>
                <div><dt>Modelo 3D</dt><dd>{SEGURADORA_VEHICLE_MODELS_3D[vehicle.modelo3d]?.label ?? vehicle.modelo3d}</dd></div>
                <div><dt>Dispositivo</dt><dd data-empty={!vehicle.dispositivo || undefined}>{vehicle.dispositivo ? `ESP32 ${vehicle.dispositivo}` : 'sem dispositivo'}</dd></div>
              </dl>
              <div className="seguradora-vehicles-actions">
                <button type="button" onClick={() => onUse(vehicle)}><Play aria-hidden="true" /> Usar no simulador</button>
                <button type="button" onClick={() => open('edit', vehicle)} aria-label={`Editar ${vehicle.id}`}><Pencil aria-hidden="true" /> Editar</button>
                {confirmingId !== vehicle.id && (
                  <button type="button" onClick={() => { setConfirmingId(vehicle.id); setDeleteError(null); }} aria-label={`Excluir ${vehicle.id}`}><Trash2 aria-hidden="true" /> Excluir</button>
                )}
              </div>
              {confirmingId === vehicle.id && (
                <div className="seguradora-vehicles-confirm" role="group" aria-label={`Confirmar exclusão de ${vehicle.id}`}>
                  <p>
                    Excluir {vehicle.id} do cadastro? Episódios já gravados e casos do Laboratório mantêm o retrato do veículo.
                    {vehicle.dispositivo ? ` O ESP32 ${vehicle.dispositivo} fica sem veículo associado.` : ''}
                  </p>
                  {deleteError?.id === vehicle.id && <p className="seguradora-vehicles-error" role="alert">{deleteError.message}</p>}
                  <div className="seguradora-vehicles-actions">
                    <button type="button" data-tone="danger" onClick={() => remove(vehicle)} disabled={deletingId === vehicle.id}>
                      {deletingId === vehicle.id ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Trash2 aria-hidden="true" />} Excluir de vez
                    </button>
                    <button type="button" onClick={() => setConfirmingId('')} disabled={deletingId === vehicle.id}>Cancelar</button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {editing && draft && (
        <form className="seguradora-vehicles-form" onSubmit={save} noValidate aria-label={editing.mode === 'create' ? 'Novo veículo' : `Editar ${draft.id}`}>
          <header>
            <h3>{editing.mode === 'create' ? 'Novo veículo' : `Editar ${draft.id}`}</h3>
            <button type="button" onClick={() => setEditing(null)} aria-label="Fechar formulário"><X aria-hidden="true" /></button>
          </header>
          <label>
            <span>ID</span>
            <input
              name="id" value={draft.id} disabled={editing.mode === 'edit'} aria-invalid={invalid('id')}
              placeholder="trator-0002" autoComplete="off"
              onChange={(event) => patch({ id: event.target.value })}
            />
            {editing.mode === 'edit' && <small>O ID não muda depois de criado.</small>}
          </label>
          <label>
            <span>Veículo</span>
            <select
              name="veiculo" value={draft.veiculo} aria-invalid={invalid('veiculo')}
              onChange={(event) => {
                const veiculo = event.target.value as SeguradoraVehicleType;
                patch({ veiculo, modelo3d: defaultModel3dFor(veiculo) });
              }}
            >
              {SEGURADORA_VEHICLE_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
            </select>
          </label>
          <label>
            <span>Placa</span>
            <input
              name="placa" value={draft.placa} aria-invalid={invalid('placa')} autoComplete="off"
              placeholder={draft.veiculo === 'Trator' ? 'Placa ou identificação interna (ex. TRT0001)' : 'ABC1D23'}
              onChange={(event) => patch({ placa: event.target.value })}
            />
          </label>
          <label>
            <span>Modelo (cadastro)</span>
            <input
              name="modelo" value={draft.modelo} aria-invalid={invalid('modelo')} autoComplete="off"
              placeholder={draft.veiculo === 'Trator' ? 'John Deere 6110J' : 'Scania R450'}
              onChange={(event) => patch({ modelo: event.target.value })}
            />
          </label>
          <label>
            <span>Modelo 3D</span>
            <select
              name="modelo3d" value={draft.modelo3d} aria-invalid={invalid('modelo3d')}
              onChange={(event) => patch({ modelo3d: event.target.value as SeguradoraVehicleModel3dId })}
            >
              {MODEL_OPTIONS.filter((item) => item.vehicleType === draft.veiculo).map((item) => (
                <option key={item.id} value={item.id}>{item.label}</option>
              ))}
            </select>
          </label>
          <label>
            <span>Dispositivo (ESP32)</span>
            <input
              name="dispositivo" value={draft.dispositivo} aria-invalid={invalid('dispositivo')} autoComplete="off"
              placeholder="ex. 001" aria-describedby="seguradora-vehicle-device-hint"
              onChange={(event) => patch({ dispositivo: event.target.value })}
            />
            <small id="seguradora-vehicle-device-hint">O ID que o ESP32 publica no feed. Com ele, o modo físico mostra este veículo. Vazio = sem dispositivo.</small>
          </label>
          {fieldError && <p className="seguradora-vehicles-error" role="alert">{fieldError.message}</p>}
          <div className="seguradora-vehicles-actions">
            <button type="submit" disabled={saving}>
              {saving ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
              {editing.mode === 'create' ? 'Cadastrar' : 'Salvar'}
            </button>
            <button type="button" onClick={() => setEditing(null)}>Cancelar</button>
          </div>
        </form>
      )}
    </section>
  );
}
