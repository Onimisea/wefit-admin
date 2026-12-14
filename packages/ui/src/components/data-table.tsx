"use client"

import {
  columnVisibilityFeature,
  functionalUpdate,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type ColumnDef,
  type ColumnVisibilityState,
  type OnChangeFn,
  type RowData,
  type RowSelectionState,
} from "@tanstack/react-table"
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  ChevronDown,
  Search,
} from "lucide-react"
import { useState, type ComponentProps, type ReactNode } from "react"
import { Form, Group, Text } from "react-aria-components"

import { Button } from "@workspace/ui/components/button"
import { Checkbox } from "@workspace/ui/components/checkbox"
import {
  DropdownMenu,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import { FieldContent } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import {
  PillFormSubmit,
  pillFieldClassName,
  pillInputClassName,
} from "@workspace/ui/components/pill-form-controls"
import { Separator } from "@workspace/ui/components/separator"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
import { cn } from "@workspace/ui/lib/utils"

const features = tableFeatures({
  columnVisibilityFeature,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
})

export type DataTableColumn<T extends RowData> = ColumnDef<
  typeof features,
  T
> & {
  id: string
  header: string
}

export type DataTableOrder = { id: string; desc: boolean }
export type DataTableSelection = RowSelectionState

type SearchConfig = {
  label: string
  placeholder: string
  value: string
  maxLength?: number
  onSubmit: (value: string) => void
}

type MenuOption = { value: string; label: string }

type Filter = {
  label: string
  value: string
  options: readonly MenuOption[]
  onChange: (value: string) => void
}

type DataTableProps<T extends RowData> = {
  label: string
  data: T[] | undefined
  columns: DataTableColumn<T>[]
  getRowId: (row: T) => string
  getRowLabel: (row: T) => string
  empty: string
  busy?: boolean
  disabled?: boolean
  notice?: ReactNode
  initialVisibility?: ColumnVisibilityState
  search?: SearchConfig
  filters?: readonly Filter[]
  sorting?: {
    order: DataTableOrder
    options: readonly (DataTableOrder & { label: string })[]
    onChange: (order: DataTableOrder) => void
  }
  pagination: {
    page: number
    size: number
    sizes: readonly number[]
    total: number
    onChange: (page: number, size: number) => void
  }
  selection: {
    value: RowSelectionState
    onChange: OnChangeFn<RowSelectionState>
  }
  rowAction?: {
    column: string
    activeId?: string
    dialogId: string
    onOpen: (row: T) => void
  }
}

const compactCell =
  "max-md:flex max-md:flex-wrap max-md:items-center max-md:justify-between max-md:gap-x-3 max-md:gap-y-1 max-md:px-0 max-md:py-1"
const tableButton =
  "min-h-11 rounded-full border-wefit-border-control bg-wefit-forest px-4 text-wefit-white"
const numbers = new Intl.NumberFormat("en-NG")

type TableMenuProps = Pick<
  ComponentProps<typeof DropdownMenu>,
  | "selectionMode"
  | "selectedKeys"
  | "onSelectionChange"
  | "disallowEmptySelection"
> & {
  label: string
  valueLabel?: string
  options: readonly (MenuOption & { onAction?: () => void })[]
  disabled: boolean
  busy: boolean
}

function TableMenu({
  label,
  valueLabel,
  options,
  disabled,
  busy,
  ...selection
}: TableMenuProps) {
  return (
    <DropdownMenuTrigger>
      <Button
        variant="outline"
        aria-label={valueLabel ? `${label}, ${valueLabel}` : label}
        isDisabled={disabled}
        isPending={busy && !disabled}
        className={cn(
          tableButton,
          "h-auto min-h-12 max-w-full justify-between gap-3 py-2 text-start text-base font-bold whitespace-normal aria-expanded:border-wefit-lime data-pending:opacity-50",
          "focus-visible:border-wefit-border-control focus-visible:bg-wefit-lime focus-visible:text-wefit-ink focus-visible:[box-shadow:none] focus-visible:outline-none",
          "forced-colors:focus-visible:bg-[Highlight] forced-colors:focus-visible:text-[HighlightText] forced-colors:focus-visible:forced-color-adjust-none"
        )}
      >
        {valueLabel ?? label}
        <ChevronDown aria-hidden="true" />
      </Button>
      <DropdownMenu
        {...selection}
        className="w-(--trigger-width) max-w-[calc(100vw-1.5rem)] rounded-xl border border-wefit-border-control bg-wefit-forest text-wefit-white"
      >
        {options.map((option) => (
          <DropdownMenuItem
            key={option.value}
            id={option.value}
            onAction={option.onAction}
            shouldCloseOnSelect={selection.selectionMode === "single"}
            className="group/option min-h-11 cursor-pointer wrap-anywhere data-focused:bg-wefit-hover data-focused:text-wefit-white"
          >
            <Check
              aria-hidden="true"
              className="invisible text-wefit-lime group-data-selected/option:visible"
            />
            {option.label}
          </DropdownMenuItem>
        ))}
      </DropdownMenu>
    </DropdownMenuTrigger>
  )
}

function TableChoice({
  label,
  value,
  options,
  onChange,
  busy,
  disabled,
}: Filter & Pick<TableMenuProps, "busy" | "disabled">) {
  return (
    <TableMenu
      label={label}
      valueLabel={options.find((option) => option.value === value)?.label}
      options={options.map((option) => ({
        ...option,
        onAction: () => {
          if (option.value !== value) onChange(option.value)
        },
      }))}
      busy={busy}
      disabled={disabled}
      selectionMode="single"
      disallowEmptySelection
      selectedKeys={[value]}
    />
  )
}

function orderKey(order: DataTableOrder) {
  return `${order.id}:${order.desc ? "desc" : "asc"}`
}

function DataTableSearch({
  search,
  disabled,
}: {
  search: SearchConfig
  disabled: boolean
}) {
  const [draft, setDraft] = useState(search.value)

  return (
    <Form
      aria-label={search.label}
      onSubmit={(event) => {
        event.preventDefault()
        if (!disabled) search.onSubmit(draft.trim())
      }}
      className="desktop-lg:max-w-[40.8rem] min-w-0 flex-1"
    >
      <FieldContent
        className={cn(
          pillFieldClassName,
          "mobile-xl:flex-col mobile-xl:rounded-[1.75rem] md:flex-row md:rounded-full"
        )}
      >
        <Group className="relative w-full min-w-0 md:w-auto md:flex-1">
          <Input
            aria-label={search.placeholder}
            type="search"
            placeholder={search.placeholder}
            autoComplete="off"
            maxLength={search.maxLength}
            disabled={disabled}
            value={draft}
            onChange={(event) => {
              const value = event.target.value
              setDraft(value)
              if (!value && search.value) search.onSubmit("")
            }}
            className={cn(pillInputClassName, "pl-10")}
          />
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-wefit-text-secondary"
          />
        </Group>
        <PillFormSubmit isDisabled={disabled} className="w-full md:w-auto">
          Find
        </PillFormSubmit>
      </FieldContent>
    </Form>
  )
}

export function DataTable<T extends RowData>({
  label,
  data,
  columns,
  getRowId,
  getRowLabel,
  empty,
  busy = false,
  disabled = false,
  notice,
  initialVisibility,
  search,
  filters,
  sorting,
  pagination,
  selection,
  rowAction,
}: DataTableProps<T>) {
  const locked = disabled || busy
  const paginationState = {
    pageIndex: pagination.page - 1,
    pageSize: pagination.size,
  }
  const table = useTable({
    features,
    columns,
    data: data ?? [],
    getRowId,
    rowCount: pagination.total,
    manualPagination: true,
    manualSorting: true,
    enableSortingRemoval: false,
    enableMultiSort: false,
    initialState: { columnVisibility: initialVisibility ?? {} },
    state: {
      pagination: paginationState,
      rowSelection: selection.value,
      sorting: sorting ? [sorting.order] : [],
    },
    onPaginationChange: (updater) => {
      const next = functionalUpdate(updater, paginationState)
      pagination.onChange(next.pageIndex + 1, next.pageSize)
    },
    onRowSelectionChange: selection.onChange,
    onSortingChange: sorting
      ? (updater) => {
          const [next] = functionalUpdate(updater, [sorting.order])
          if (next) sorting.onChange(next)
        }
      : undefined,
  })
  const rows = table.getRowModel().rows
  const headers = table.getFlatHeaders()
  const hideable = table
    .getAllLeafColumns()
    .filter((column) => column.getCanHide())
  const selectedCount = Object.values(selection.value).filter(Boolean).length
  const offset = paginationState.pageIndex * pagination.size
  const sortValue = sorting ? orderKey(sorting.order) : ""

  return (
    <Group className="flex min-w-0 flex-col gap-4">
      {search && (
        <Group className="desktop-lg:pt-1.5 min-w-0 pt-1">
          <DataTableSearch search={search} disabled={locked} />
        </Group>
      )}

      {notice}

      <Group className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
        {filters?.map((filter) => (
          <TableChoice
            key={filter.label}
            {...filter}
            busy={busy}
            disabled={disabled}
          />
        ))}
        {data && sorting && (
          <TableChoice
            label="Sort rows"
            value={sortValue}
            options={sorting.options.map((option) => ({
              value: orderKey(option),
              label: option.label,
            }))}
            busy={busy}
            disabled={disabled}
            onChange={(value) => {
              const order = sorting.options.find(
                (option) => orderKey(option) === value
              )
              sorting.onChange({ id: order!.id, desc: order!.desc })
            }}
          />
        )}
        {data && hideable.length > 0 && (
          <TableMenu
            label="Columns"
            options={hideable.map((column) => ({
              value: column.id,
              label: String(column.columnDef.header),
            }))}
            busy={busy}
            disabled={disabled}
            selectionMode="multiple"
            selectedKeys={hideable
              .filter((column) => column.getIsVisible())
              .map((column) => column.id)}
            onSelectionChange={(keys) =>
              table.setColumnVisibility((current) => ({
                ...current,
                ...Object.fromEntries(
                  hideable.map((column) => [
                    column.id,
                    keys === "all" || keys.has(column.id),
                  ])
                ),
              }))
            }
          />
        )}
        <TableChoice
          label="Records per page"
          value={String(pagination.size)}
          options={pagination.sizes.map((size) => ({
            value: String(size),
            label: `${size} per page`,
          }))}
          busy={busy}
          disabled={disabled}
          onChange={(size) => pagination.onChange(1, Number(size))}
        />
        {data && (
          <Group className="flex min-w-0 flex-wrap items-center gap-x-3 sm:ms-auto">
            <Checkbox
              aria-label="Select all rows on this page"
              isSelected={table.getIsAllPageRowsSelected()}
              isIndeterminate={table.getIsSomePageRowsSelected()}
              isDisabled={locked || rows.length === 0}
              onChange={(checked) => table.toggleAllPageRowsSelected(checked)}
              className="text-sm"
            >
              Select page
            </Checkbox>
            <Text role="status" className="text-sm text-wefit-text-secondary">
              {numbers.format(selectedCount)}{" "}
              {selectedCount === 1 ? "row" : "rows"} selected
            </Text>
            {selectedCount > 0 && (
              <Button
                variant="ghost"
                className="focus-visible:wefit-focus! min-h-11 rounded-full"
                isDisabled={locked}
                onPress={() => table.setRowSelection({})}
              >
                Clear selection
              </Button>
            )}
          </Group>
        )}
      </Group>

      {data && (
        <>
          <Group
            aria-label={label}
            aria-busy={busy}
            className="min-w-0 [&>[data-slot=table-container]]:overflow-visible"
          >
            <Table
              role="table"
              aria-label={label}
              className="desktop-lg:text-lg table-fixed border-separate border-spacing-0 text-sm max-md:block"
            >
              <TableHeader
                role="rowgroup"
                className="top-0 z-10 bg-wefit-forest max-md:sr-only md:sticky"
              >
                <TableRow className="hover:bg-transparent [&_th]:border-y [&_th]:border-wefit-border-subtle [&_th]:text-wefit-white">
                  <TableHead scope="col" className="w-14 rounded-s-xl border-s">
                    <Text className="sr-only">Selection</Text>
                  </TableHead>
                  {headers.map((header) => {
                    const sort = header.column.getIsSorted()
                    const SortIcon =
                      sort === "asc"
                        ? ArrowUp
                        : sort === "desc"
                          ? ArrowDown
                          : ArrowUpDown
                    const heading = String(header.column.columnDef.header)
                    return (
                      <TableHead
                        key={header.id}
                        scope="col"
                        aria-sort={
                          sort === "asc"
                            ? "ascending"
                            : sort === "desc"
                              ? "descending"
                              : undefined
                        }
                        className="whitespace-normal last:rounded-e-xl last:border-e"
                      >
                        {sorting && header.column.getCanSort() ? (
                          <>
                            <Text className="md:hidden">{heading}</Text>
                            <Button
                              variant="ghost"
                              aria-label={`Sort by ${heading}`}
                              isDisabled={locked}
                              onPress={() => header.column.toggleSorting()}
                              className="focus-visible:wefit-focus! h-auto min-h-11 justify-start px-1 text-start font-bold whitespace-normal max-md:hidden"
                            >
                              {heading}
                              <SortIcon aria-hidden="true" />
                            </Button>
                          </>
                        ) : (
                          <Text className="font-bold">{heading}</Text>
                        )}
                      </TableHead>
                    )
                  })}
                </TableRow>
              </TableHeader>

              <TableBody
                role="rowgroup"
                className="max-md:block max-md:space-y-2 md:before:table-row md:before:h-2 md:before:content-['']"
              >
                {rows.length === 0 && (
                  <TableRow
                    role="row"
                    className="hover:bg-transparent max-md:block"
                  >
                    <TableCell
                      role="cell"
                      colSpan={headers.length + 1}
                      className="px-3 py-4 whitespace-normal text-wefit-text-secondary max-md:block"
                    >
                      <Text role="status">{empty}</Text>
                    </TableCell>
                  </TableRow>
                )}
                {rows.map((row) => {
                  const active = row.id === rowAction?.activeId
                  const checked = row.getIsSelected()
                  const rowLabel = getRowLabel(row.original)
                  return (
                    <TableRow
                      key={row.id}
                      role="row"
                      data-state={active ? "selected" : undefined}
                      onClick={
                        rowAction
                          ? () => rowAction.onOpen(row.original)
                          : undefined
                      }
                      className={cn(
                        "bg-wefit-white/[.025] hover:bg-wefit-forest data-[state=selected]:bg-wefit-forest",
                        "max-md:grid max-md:grid-cols-[auto_minmax(0,1fr)] max-md:items-center max-md:rounded-xl max-md:border max-md:border-wefit-border-subtle max-md:px-2 max-md:py-1",
                        "md:[&_td]:min-h-11 md:[&_td]:border-b md:[&_td]:border-wefit-border-subtle md:[&_td]:px-2 md:[&_td]:py-1 md:[&_td:first-child]:rounded-s-xl md:[&_td:last-child]:rounded-e-xl",
                        rowAction && "cursor-pointer"
                      )}
                    >
                      <TableCell
                        role="cell"
                        onClick={(event) => event.stopPropagation()}
                        className="max-md:block max-md:p-0"
                      >
                        <Checkbox
                          aria-label={`Select ${rowLabel}`}
                          isDisabled={locked}
                          isSelected={checked}
                          onChange={(value) => row.toggleSelected(value)}
                        />
                      </TableCell>
                      {row.getVisibleCells().map((cell) =>
                        rowAction?.column === cell.column.id ? (
                          <TableCell
                            key={cell.id}
                            role="cell"
                            className="max-md:block max-md:p-0"
                          >
                            <Button
                              variant="ghost"
                              aria-label={`View ${rowLabel}`}
                              aria-expanded={active}
                              aria-controls={
                                active ? rowAction.dialogId : undefined
                              }
                              onClick={(event) => event.stopPropagation()}
                              onPress={() => rowAction.onOpen(row.original)}
                              className="focus-visible:wefit-focus! h-auto min-h-11 w-full justify-start px-1 py-1.5 text-start leading-tight font-normal wrap-anywhere whitespace-normal hover:bg-transparent aria-expanded:bg-transparent max-md:font-bold md:scroll-mt-12"
                            >
                              <table.FlexRender cell={cell} />
                            </Button>
                          </TableCell>
                        ) : (
                          <TableCell
                            key={cell.id}
                            role="cell"
                            className={cn(
                              compactCell,
                              "wrap-anywhere whitespace-normal max-md:col-span-2"
                            )}
                          >
                            <Text
                              aria-hidden="true"
                              className="text-wefit-text-secondary md:hidden"
                            >
                              {String(cell.column.columnDef.header)}
                            </Text>
                            <table.FlexRender cell={cell} />
                          </TableCell>
                        )
                      )}
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </Group>

          <Separator className="bg-wefit-border-subtle" />
          <Group
            aria-label="Pagination"
            className="flex min-w-0 flex-wrap items-center justify-between gap-3"
          >
            <Text role="status" className="text-sm text-wefit-text-secondary">
              {rows.length > 0
                ? `Showing ${numbers.format(offset + 1)}–${numbers.format(offset + rows.length)} of ${numbers.format(pagination.total)} entries`
                : "No entries"}
            </Text>
            <Group className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                className={cn(tableButton, "focus-visible:wefit-focus!")}
                isDisabled={locked || !table.getCanPreviousPage()}
                onPress={() => table.previousPage()}
              >
                Previous
              </Button>
              <Text className="text-sm">
                Page {numbers.format(pagination.page)}
              </Text>
              <Button
                variant="outline"
                className={cn(tableButton, "focus-visible:wefit-focus!")}
                isDisabled={locked || !table.getCanNextPage()}
                onPress={() => table.nextPage()}
              >
                Next
              </Button>
            </Group>
          </Group>
        </>
      )}
    </Group>
  )
}
