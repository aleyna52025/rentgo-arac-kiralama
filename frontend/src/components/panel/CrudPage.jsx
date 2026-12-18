import { useCallback, useState } from 'react'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Pencil, Plus, Search, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { PanelCard } from './PanelParts'
import { Button, ConfirmDialog, DataTable, DatePicker, Input, Modal, PageHeader, Pagination, Select, Seo, Textarea } from '../ui'
import { parseApiError } from '../../utils/errors'
import { pageCountOf } from '../../utils/pagination'
import { lower, tx } from '../../i18n'

const PAGE_SIZE = 15

export default function CrudPage({
  title, description, singular, queryKey, list, paginated = false, searchable = false, columns, fields, emptyValues,
  toForm = (row) => row, toPayload = (values) => values, create, update, remove, deleteLabel = (row) => row.name,
  modalSize = 'md',
}) {
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState(null)
  const [errors, setErrors] = useState({})
  const [deleting, setDeleting] = useState(null)
  const closeEditor = useCallback(() => setEditing(null), [])
  const closeDelete = useCallback(() => setDeleting(null), [])

  const params = paginated ? { page, page_size: PAGE_SIZE, ...(search && { search }) } : {}
  const { data, isLoading, isError, error, refetch, isPlaceholderData } = useQuery({
    queryKey: [...queryKey, params],
    queryFn: () => list(params),
    placeholderData: keepPreviousData,
  })
  const rows = (paginated ? data?.results : data) ?? []

  const save = useMutation({
    mutationFn: ({ row, values }) => (row ? update(row.id, toPayload(values, row)) : create(toPayload(values, null))),
    onSuccess: (_, { row }) => {
      toast.success(row ? tx('{singular} güncellendi.', { singular }) : tx('{singular} eklendi.', { singular }))
      setEditing(null)
      queryClient.invalidateQueries({ queryKey })
    },
    onError: (e) => {
      const parsed = parseApiError(e)
      const known = Object.fromEntries(Object.entries(parsed.fieldErrors).filter(([k]) => fields.some((f) => f.name === k)))
      setErrors(Object.fromEntries(Object.entries(known).map(([k, v]) => [k, v[0]])))
      if (!Object.keys(known).length) toast.error(Object.values(parsed.fieldErrors)[0]?.[0] ?? parsed.message)
    },
  })

  const del = useMutation({
    mutationFn: (row) => remove(row.id),
    onSuccess: () => {
      toast.success(tx('{singular} silindi.', { singular }))
      setDeleting(null)
      queryClient.invalidateQueries({ queryKey })
    },
    onError: (e) => {
      toast.error(parseApiError(e).message)
      setDeleting(null)
    },
  })

  const open = (row) => {
    setErrors({})
    setEditing({ row, values: row ? toForm(row) : { ...emptyValues } })
  }
  const setValue = (name, value) => setEditing((s) => ({ ...s, values: { ...s.values, [name]: value } }))

  const tableColumns = [
    ...columns,
    {
      key: '_actions', header: '', align: 'right',
      render: (row) => (
        <div className="flex justify-end gap-1">
          <Button size="sm" variant="ghost" onClick={() => open(row)} aria-label={tx('{row} düzenle', { row: deleteLabel(row) })}><Pencil size={15} /></Button>
          {remove && <Button size="sm" variant="ghost" onClick={() => setDeleting(row)} aria-label={tx('{row} sil', { row: deleteLabel(row) })} className="text-danger"><Trash2 size={15} /></Button>}
        </div>
      ),
    },
  ]

  const renderField = (f) => {
    const v = editing.values[f.name]
    const common = { label: f.label, required: f.required, hint: f.hint, error: errors[f.name], className: f.wide ? 'sm:col-span-2' : undefined }
    switch (f.type) {
      case 'textarea':
        return <Textarea key={f.name} {...common} rows={3} value={v ?? ''} onChange={(e) => setValue(f.name, e.target.value)} />
      case 'select':
        return <Select key={f.name} {...common} options={f.options} placeholder={f.placeholder ?? tx('Seçin')} value={v ?? ''} onChange={(e) => setValue(f.name, e.target.value)} />
      case 'date':
        return <DatePicker key={f.name} {...common} value={v ?? null} onChange={(d) => setValue(f.name, d)} />
      case 'checkbox':
        return (
          <label key={f.name} className="flex cursor-pointer items-center gap-2.5 self-end pb-3 text-sm text-text">
            <input type="checkbox" className="h-4 w-4 rounded-sm accent-primary" checked={Boolean(v)} onChange={(e) => setValue(f.name, e.target.checked)} />
            {f.label}
          </label>
        )
      case 'file':
        return (
          <div key={f.name} className={f.wide ? 'sm:col-span-2' : undefined}>
            <p className="mb-1.5 text-[13px] font-medium text-text">{f.label}</p>
            <input type="file" accept="image/jpeg,image/png,image/webp" aria-label={f.label}
              onChange={(e) => setValue(f.name, e.target.files?.[0] ?? undefined)}
              className="block w-full text-sm text-muted file:mr-3 file:rounded-sm file:border file:border-border file:bg-white file:px-3 file:py-2 file:text-sm file:font-medium file:text-text hover:file:bg-surface" />
            {errors[f.name] ? <p role="alert" className="mt-1.5 text-[13px] font-medium text-danger">{errors[f.name]}</p> : f.hint && <p className="mt-1.5 text-[13px] text-muted">{f.hint}</p>}
          </div>
        )
      default:
        return <Input key={f.name} {...common} type={f.type ?? 'text'} step={f.step} min={f.min} value={v ?? ''} onChange={(e) => setValue(f.name, e.target.value)} />
    }
  }

  return (
    <>
      <Seo title={title} noIndex />
      <PageHeader title={title} description={description} actions={<Button leftIcon={<Plus size={16} />} onClick={() => open(null)}>{tx('{singular} ekle', { singular })}</Button>} />
      {searchable && (
        <form className="mb-4 flex max-w-md gap-2" onSubmit={(e) => { e.preventDefault(); setPage(1); setSearch(new FormData(e.currentTarget).get('q').trim()) }}>
          <Input name="q" aria-label={tx('Ara')} placeholder={tx('Ara…')} icon={Search} defaultValue={search} />
          <Button type="submit" variant="outline">{tx('Ara')}</Button>
        </form>
      )}
      <PanelCard className={isPlaceholderData ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
        <DataTable columns={tableColumns} rows={rows} loading={isLoading} error={isError ? error : null} onRetry={refetch} caption={title} />
      </PanelCard>
      {paginated && data && <Pagination page={page} pageCount={pageCountOf(data.count, PAGE_SIZE)} onChange={setPage} className="mt-6" />}

      <Modal
        open={Boolean(editing)}
        onClose={closeEditor}
        size={modalSize}
        title={editing?.row ? tx('{singular} düzenle', { singular }) : tx('Yeni {singular}', { singular: lower(singular) })}
        footer={<><Button variant="outline" onClick={closeEditor} disabled={save.isPending}>{tx('Vazgeç')}</Button><Button loading={save.isPending} onClick={() => save.mutate(editing)}>{tx('Kaydet')}</Button></>}
      >
        {editing && (
          <form className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); save.mutate(editing) }} noValidate>
            {fields.map(renderField)}
            <button type="submit" className="hidden" aria-hidden="true" tabIndex={-1} />
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={closeDelete}
        onConfirm={() => del.mutate(deleting)}
        loading={del.isPending}
        title={tx('{singular} silinsin mi?', { singular })}
        description={deleting ? tx('"{deleting}" kalıcı olarak silinecek. Bu kayıt bir rezervasyonda kullanıldıysa sistem silmeye izin vermez.', { deleting: deleteLabel(deleting) }) : ''}
        confirmLabel={tx('Evet, sil')}
      />
    </>
  )
}
