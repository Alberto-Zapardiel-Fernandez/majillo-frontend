import { useEffect, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { ApiError } from '../../lib/api/client'
import {
  createBrand,
  createCategory,
  createColor,
  createSize,
  deleteBrand,
  deleteCategory,
  deleteColor,
  deleteSize,
  listBrands,
  listCategories,
  listColors,
  listSizes,
  updateBrand,
  updateCategory,
  updateColor,
  updateSize,
} from '../../lib/api/catalog'
import type { ColorOption, NamedOption, SizeOption } from '../../lib/api/catalog'

type MasterDataState = {
  categories: NamedOption[]
  brands: NamedOption[]
  sizes: SizeOption[]
  colors: ColorOption[]
}

type FormState = {
  category: string
  brand: string
  sizeCode: string
  sizeName: string
  colorCode: string
  colorName: string
  colorHex: string
}

const emptyForm: FormState = {
  category: '',
  brand: '',
  sizeCode: '',
  sizeName: '',
  colorCode: '',
  colorName: '',
  colorHex: '',
}

const emptyData: MasterDataState = {
  categories: [],
  brands: [],
  sizes: [],
  colors: [],
}

export function MasterDataPage() {
  const [data, setData] = useState<MasterDataState>(emptyData)
  const [form, setForm] = useState<FormState>(emptyForm)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState<string | null>(null)
  const [editing, setEditing] = useState<{ kind: MasterDataKind; id: string } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  async function load() {
    try {
      const [categories, brands, sizes, colors] = await Promise.all([
        listCategories(),
        listBrands(),
        listSizes(),
        listColors(),
      ])
      setData({ categories, brands, sizes, colors })
    } catch (caught) {
      setError(
        caught instanceof ApiError && caught.status === 401
          ? 'La sesión administrativa ha caducado. Vuelve a iniciar sesión.'
          : 'No hemos podido cargar los datos maestros.',
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
  }, [])

  function setField<K extends keyof FormState>(field: K, value: FormState[K]) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  async function submit(
    event: FormEvent<HTMLFormElement>,
    kind: 'category' | 'brand' | 'size' | 'color',
  ) {
    event.preventDefault()
    setSaving(kind)
    setError(null)
    setSuccess(null)

    try {
      if (kind === 'category') {
        if (editing?.kind === kind) await updateCategory(editing.id, form.category)
        else await createCategory(form.category)
        setSuccess(`Categoría ${editing?.kind === kind ? 'actualizada' : 'creada'} correctamente.`)
      } else if (kind === 'brand') {
        if (editing?.kind === kind) await updateBrand(editing.id, form.brand)
        else await createBrand(form.brand)
        setSuccess(`Marca ${editing?.kind === kind ? 'actualizada' : 'creada'} correctamente.`)
      } else if (kind === 'size') {
        if (editing?.kind === kind) await updateSize(editing.id, form.sizeCode, form.sizeName)
        else await createSize(form.sizeCode, form.sizeName)
        setSuccess(`Talla ${editing?.kind === kind ? 'actualizada' : 'creada'} correctamente.`)
      } else {
        if (editing?.kind === kind) await updateColor(editing.id, form.colorCode, form.colorName, form.colorHex)
        else await createColor(form.colorCode, form.colorName, form.colorHex)
        setSuccess(`Color ${editing?.kind === kind ? 'actualizado' : 'creado'} correctamente.`)
      }
      setForm(emptyForm)
      setEditing(null)
      await load()
    } catch (caught) {
      if (caught instanceof ApiError && (caught.status === 409 || caught.status === 500)) {
        setError('Ya existe un registro con ese nombre o código.')
      } else if (caught instanceof ApiError && caught.status === 401) {
        setError('La sesión administrativa ha caducado. Vuelve a iniciar sesión.')
      } else {
        setError('No hemos podido guardar el dato maestro. Revisa la información.')
      }
    } finally {
      setSaving(null)
    }
  }

  function edit(kind: MasterDataKind, item: NamedOption | SizeOption | ColorOption) {
    setEditing({ kind, id: item.id })
    if (kind === 'category' || kind === 'brand') {
      setField(kind, item.name)
    } else if (kind === 'size' && 'code' in item) {
      setForm((current) => ({ ...current, sizeCode: item.code, sizeName: item.name }))
    } else if (kind === 'color' && 'code' in item) {
      setForm((current) => ({
        ...current,
        colorCode: item.code,
        colorName: item.name,
        colorHex: 'hexCode' in item ? item.hexCode ?? '' : '',
      }))
    }
    setError(null)
    setSuccess(null)
  }

  async function remove(kind: MasterDataKind, id: string, label: string) {
    if (!window.confirm(`¿Quieres eliminar "${label}"?`)) return
    setError(null)
    setSuccess(null)
    try {
      if (kind === 'category') await deleteCategory(id)
      else if (kind === 'brand') await deleteBrand(id)
      else if (kind === 'size') await deleteSize(id)
      else await deleteColor(id)
      if (editing?.id === id) {
        setEditing(null)
        setForm(emptyForm)
      }
      setSuccess(`${label} eliminado correctamente.`)
      await load()
    } catch (caught) {
      setError(
        caught instanceof ApiError && caught.status === 400
          ? 'No se puede eliminar porque este dato ya está siendo utilizado.'
          : 'No hemos podido eliminar el dato seleccionado.',
      )
    }
  }

  function labelOf(item: NamedOption | SizeOption | ColorOption) {
    return 'code' in item ? `${item.code} · ${item.name}` : item.name
  }

  return (
    <section className="page-section">
      <span className="eyebrow">Configuración del catálogo</span>
      <h1>Datos maestros</h1>
      <p className="muted">
        Crea las opciones que estarán disponibles al dar de alta productos y sus variantes.
      </p>
      {error && <p className="form-error" role="alert">{error}</p>}
      {success && <p className="form-success" role="status">{success}</p>}

      <div className="master-data-grid">
        <MasterDataCard
          title="Categorías"
          description="Tipos generales de producto."
          items={data.categories}
          kind="category"
          editingId={editing?.kind === 'category' ? editing.id : null}
          loading={loading}
          inputId="master-category"
          inputLabel="Nombre de la categoría"
          value={form.category}
          saving={saving === 'category'}
          onChange={(value) => setField('category', value)}
          onSubmit={(event) => void submit(event, 'category')}
          onEdit={(item) => edit('category', item)}
          onDelete={(item) => void remove('category', item.id, item.name)}
          onCancel={() => { setEditing(null); setForm(emptyForm) }}
        />
        <MasterDataCard
          title="Marcas"
          description="Marcas disponibles para los productos."
          items={data.brands}
          kind="brand"
          editingId={editing?.kind === 'brand' ? editing.id : null}
          loading={loading}
          inputId="master-brand"
          inputLabel="Nombre de la marca"
          value={form.brand}
          saving={saving === 'brand'}
          onChange={(value) => setField('brand', value)}
          onSubmit={(event) => void submit(event, 'brand')}
          onEdit={(item) => edit('brand', item)}
          onDelete={(item) => void remove('brand', item.id, item.name)}
          onCancel={() => { setEditing(null); setForm(emptyForm) }}
        />
        <MasterDataCard
          title="Tallas"
          description="Tallas reutilizables en las variantes."
          items={data.sizes}
          kind="size"
          editingId={editing?.kind === 'size' ? editing.id : null}
          loading={loading}
          inputId="master-size-code"
          inputLabel="Código"
          value={form.sizeCode}
          saving={saving === 'size'}
          onChange={(value) => setField('sizeCode', value)}
          onSubmit={(event) => void submit(event, 'size')}
          onEdit={(item) => edit('size', item)}
          onDelete={(item) => void remove('size', item.id, labelOf(item))}
          onCancel={() => { setEditing(null); setForm(emptyForm) }}
          extraField={
            <div className="field">
              <label htmlFor="master-size-name">Nombre</label>
              <input
                id="master-size-name"
                required
                value={form.sizeName}
                onChange={(event) => setField('sizeName', event.target.value)}
              />
            </div>
          }
        />
        <MasterDataCard
          title="Colores"
          description="Colores disponibles para las variantes."
          items={data.colors}
          kind="color"
          editingId={editing?.kind === 'color' ? editing.id : null}
          loading={loading}
          inputId="master-color-code"
          inputLabel="Código"
          value={form.colorCode}
          saving={saving === 'color'}
          onChange={(value) => setField('colorCode', value)}
          onSubmit={(event) => void submit(event, 'color')}
          onEdit={(item) => edit('color', item)}
          onDelete={(item) => void remove('color', item.id, labelOf(item))}
          onCancel={() => { setEditing(null); setForm(emptyForm) }}
          extraField={
            <>
              <div className="field">
                <label htmlFor="master-color-name">Nombre</label>
                <input
                  id="master-color-name"
                  required
                  value={form.colorName}
                  onChange={(event) => setField('colorName', event.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="master-color-hex">Color hexadecimal</label>
                <input
                  id="master-color-hex"
                  placeholder="#000000"
                  pattern="^#[0-9A-Fa-f]{6}$"
                  value={form.colorHex}
                  onChange={(event) => setField('colorHex', event.target.value)}
                />
              </div>
            </>
          }
        />
      </div>
    </section>
  )
}

type MasterDataCardProps = {
  title: string
  description: string
  items: Array<NamedOption | SizeOption | ColorOption>
  kind: MasterDataKind
  editingId: string | null
  loading: boolean
  inputId: string
  inputLabel: string
  value: string
  saving: boolean
  onChange: (value: string) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  onEdit: (item: NamedOption | SizeOption | ColorOption) => void
  onDelete: (item: NamedOption | SizeOption | ColorOption) => void
  onCancel: () => void
  extraField?: ReactNode
}

type MasterDataKind = 'category' | 'brand' | 'size' | 'color'

function MasterDataCard({
  title,
  description,
  items,
  editingId,
  loading,
  inputId,
  inputLabel,
  value,
  saving,
  onChange,
  onSubmit,
  onEdit,
  onDelete,
  onCancel,
  extraField,
}: MasterDataCardProps) {
  return (
    <section className="dashboard-panel master-data-card">
      <div className="panel-heading">
        <div><span className="eyebrow">Datos maestros</span><h2>{title}</h2></div>
      </div>
      <p className="muted">{description}</p>
      <form className="master-data-form" onSubmit={onSubmit}>
        <div className="field">
          <label htmlFor={inputId}>{inputLabel}</label>
          <input id={inputId} required value={value} onChange={(event) => onChange(event.target.value)} />
        </div>
        {extraField}
        <button className="button" type="submit" disabled={saving}>
          {saving ? 'Guardando...' : editingId ? 'Guardar cambios' : 'Añadir'}
        </button>
        {editingId && <button className="button secondary" type="button" onClick={onCancel}>Cancelar</button>}
      </form>
      <div className="master-data-list">
        <strong>Registrados</strong>
        {loading ? <span className="muted">Cargando...</span> : items.length === 0 ? (
          <span className="muted">Todavía no hay datos.</span>
        ) : (
          <ul>{items.map((item) => {
            const label = 'code' in item ? `${item.code} · ${item.name}` : item.name
            return (
              <li key={item.id}>
                <span>{label}</span>
                <span className="master-data-actions">
                  <button className="button secondary" type="button" onClick={() => onEdit(item)}>Editar</button>
                  <button className="button danger" type="button" onClick={() => onDelete(item)}>Eliminar</button>
                </span>
              </li>
            )
          })}</ul>
        )}
      </div>
    </section>
  )
}
