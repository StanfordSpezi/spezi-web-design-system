//
// This source file is part of the Stanford Biodesign Digital Health Spezi Web Design System open-source project
//
// SPDX-FileCopyrightText: 2024 Stanford University and the project authors (see CONTRIBUTORS.md)
//
// SPDX-License-Identifier: MIT
//

import { defaultFilter, useCommandState } from "cmdk";
import { isBoolean, isUndefined } from "es-toolkit";
import { CheckIcon, ChevronsUpDownIcon, XIcon } from "lucide-react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type ComponentProps,
} from "react";
import { cn } from "@/utils/className";
import { Badge } from "../Badge";
import { Button } from "../Button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "../Command";
import { PopoverContent, PopoverRoot, PopoverTrigger } from "../Popover";

interface MultiSelectContextType {
  open: boolean;
  setOpen: (open: boolean) => void;
  selectedValues: Set<string>;
  toggleValue: (value: string) => void;
  items: Map<string, ReactNode>;
  onItemAdded: (value: string, label: ReactNode) => void;
  createdValues: Set<string>;
  createValue: (value: string) => void;
  formatValue?: (value: string) => ReactNode;
}

const MultiSelectContext = createContext<MultiSelectContextType | null>(null);

const useMultiSelectContext = () => {
  const context = useContext(MultiSelectContext);
  if (context == null) {
    throw new Error(
      "useMultiSelectContext must be used within a MultiSelectContext",
    );
  }
  return context;
};

interface MultiSelectProps {
  children: ReactNode;
  /**
   * Controlled selected values. If provided, the component acts in a controlled manner.
   */
  values?: string[];
  /**
   * Default selected values for uncontrolled usage.
   */
  defaultValues?: string[];
  /**
   * Callback fired when the selected values change.
   */
  onValuesChange?: (values: string[]) => void;
  /**
   * Function to format how a value without a matching `MultiSelectItem` appears,
   * both in the trigger badges and in the list.
   * Usually, it's useful for values created with the
   * {@link MultiSelectContentProps#create|create} option.
   *
   * @param value - The value of the created option
   * @returns ReactNode to display
   */
  formatValue?: (value: string) => ReactNode;
}

/**
 * Root component that provides context for building a multi-select input.
 *
 * Compose with {@link MultiSelectTrigger}, {@link MultiSelectValue}, and {@link MultiSelectContent}.
 *
 * @example
 * ```tsx
 * <MultiSelect>
 *   <MultiSelectTrigger className="w-full max-w-[400px]">
 *     <MultiSelectValue placeholder="Select fruit..." />
 *   </MultiSelectTrigger>
 *   <MultiSelectContent>
 *     <MultiSelectGroup>
 *       <MultiSelectItem value="apple">Apple</MultiSelectItem>
 *       <MultiSelectItem value="banana">Banana</MultiSelectItem>
 *     </MultiSelectGroup>
 *   </MultiSelectContent>
 * </MultiSelect>
 * ```
 *
 * @example
 * ```tsx
 * // With create option enabled
 * <MultiSelect formatValue={(value) => `New: ${value}`}>
 *   <MultiSelectTrigger>
 *     <MultiSelectValue placeholder="Select or create..." />
 *   </MultiSelectTrigger>
 *   <MultiSelectContent
 *     create={{ onCreateOption: (value) => console.log("Created:", value) }}
 *   >
 *     <MultiSelectItem value="apple">Apple</MultiSelectItem>
 *   </MultiSelectContent>
 * </MultiSelect>
 * ```
 */
export const MultiSelect = ({
  children,
  values,
  defaultValues,
  onValuesChange,
  formatValue,
}: MultiSelectProps) => {
  const [open, setOpen] = useState(false);
  const [selectedValues, setSelectedValues] = useState(
    new Set(values ?? defaultValues),
  );
  const [items, setItems] = useState(new Map<string, ReactNode>());
  const [createdValues, setCreatedValues] = useState(new Set<string>());
  const currentValues = values ? new Set(values) : selectedValues;

  const toggleValue = (value: string) => {
    const newSet = new Set(selectedValues);
    if (newSet.has(value)) {
      newSet.delete(value);
    } else {
      newSet.add(value);
    }
    setSelectedValues(newSet);
    onValuesChange?.(Array.from(newSet));
  };

  const onItemAdded = (value: string, label: ReactNode) => {
    setItems((prev) => {
      if (prev.get(value) === label) return prev;
      return new Map(prev).set(value, label);
    });
  };

  const createValue = (value: string) => {
    setCreatedValues((prev) => {
      if (prev.has(value)) return prev;
      return new Set(prev).add(value);
    });
    if (!currentValues.has(value)) toggleValue(value);
  };

  return (
    <MultiSelectContext.Provider
      value={{
        open,
        setOpen,
        selectedValues: currentValues,
        toggleValue,
        items,
        onItemAdded,
        createdValues,
        createValue,
        formatValue,
      }}
    >
      <PopoverRoot open={open} onOpenChange={setOpen}>
        {children}
      </PopoverRoot>
    </MultiSelectContext.Provider>
  );
};

interface MultiSelectTriggerProps
  extends Omit<ComponentProps<typeof Button>, "size" | "variant"> {}

/**
 * Clickable trigger element that opens the selection popover.
 *
 * Renders like an input using the Button component. Place `MultiSelectValue` inside to show selected items.
 *
 * @example
 * ```tsx
 * <MultiSelectTrigger>
 *   <MultiSelectValue placeholder="Choose options..." />
 * </MultiSelectTrigger>
 * ```
 */
export const MultiSelectTrigger = ({
  role = "combobox",
  "aria-expanded": propsAriaExpanded,
  className,
  children,
  ...props
}: MultiSelectTriggerProps) => {
  const { open } = useMultiSelectContext();

  return (
    <PopoverTrigger asChild>
      <Button
        {...props}
        data-slot="multi-select-trigger"
        role={role}
        size={null}
        variant={null}
        aria-expanded={propsAriaExpanded ?? open}
        className={cn(
          "group border-input bg-surface-primary ring-offset-surface placeholder:text-muted-foreground focus-ring flex h-auto min-h-10 w-full items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm",
          "[&>span]:line-clamp-1 [&>span]:text-left",
          "disabled:cursor-not-allowed disabled:opacity-50",
          className,
        )}
      >
        {children}
        <ChevronsUpDownIcon className="size-4 shrink-0 opacity-50 transition group-hover:opacity-80" />
      </Button>
    </PopoverTrigger>
  );
};

interface MultiSelectValueProps
  extends Omit<ComponentProps<"div">, "children"> {
  /**
   * Placeholder text to show when no items are selected.
   */
  placeholder?: string;
  /**
   * If true, clicking a badge removes that item from the selection.
   *
   * @default true
   */
  clickToRemove?: boolean;
  /**
   * Controls layout of badges:
   * - "wrap": always wrap to multiple lines as needed.
   * - "wrap-when-open": wrap only when the popover is open.
   * - "cutoff": single line with a "+N" badge for overflow.
   *
   * @default "wrap-when-open"
   */
  overflowBehavior?: "wrap" | "wrap-when-open" | "cutoff";
}

/**
 * Displays the current selection inside the trigger, with badges for each selected item.
 *
 * @example
 * ```tsx
 * <MultiSelectTrigger>
 *   <MultiSelectValue placeholder="Select tags..." overflowBehavior="cutoff" />
 * </MultiSelectTrigger>
 * ```
 */
export const MultiSelectValue = ({
  placeholder,
  clickToRemove = true,
  className,
  overflowBehavior = "wrap-when-open",
  ...props
}: MultiSelectValueProps) => {
  const {
    selectedValues,
    toggleValue,
    items,
    open,
    createdValues,
    formatValue,
  } = useMultiSelectContext();
  const [overflowAmount, setOverflowAmount] = useState(0);
  const valueRef = useRef<HTMLDivElement>(null);
  const overflowRef = useRef<HTMLDivElement>(null);

  const shouldWrap =
    overflowBehavior === "wrap" ||
    (overflowBehavior === "wrap-when-open" && open);

  const checkOverflow = useCallback(() => {
    if (valueRef.current == null) return;

    const containerElement = valueRef.current;
    const overflowElement = overflowRef.current;
    const items = containerElement.querySelectorAll<HTMLElement>(
      "[data-selected-item]",
    );

    if (overflowElement != null) overflowElement.style.display = "none";
    items.forEach((child) => child.style.removeProperty("display"));
    let amount = 0;
    for (let i = items.length - 1; i >= 0; i--) {
      const child = items[i];
      if (containerElement.scrollWidth <= containerElement.clientWidth) {
        break;
      }
      amount = items.length - i;
      child.style.display = "none";
      overflowElement?.style.removeProperty("display");
    }
    setOverflowAmount(amount);
  }, []);

  useLayoutEffect(() => {
    // Syncs DOM measurements with state — legitimate effect usage
    // eslint-disable-next-line react-hooks/set-state-in-effect
    checkOverflow();
  }, [selectedValues, checkOverflow, shouldWrap]);

  const handleResize = (node: HTMLDivElement) => {
    valueRef.current = node;

    const observer = new ResizeObserver(checkOverflow);
    observer.observe(node);

    return () => {
      observer.disconnect();
      valueRef.current = null;
    };
  };

  if (selectedValues.size === 0 && placeholder) {
    return (
      <span
        data-slot="multi-select-value"
        className="text-muted-foreground w-full min-w-0 overflow-hidden font-normal"
      >
        {placeholder}
      </span>
    );
  }

  return (
    <div
      {...props}
      data-slot="multi-select-value"
      ref={handleResize}
      className={cn(
        "flex w-full gap-1.5 overflow-hidden",
        shouldWrap && "h-full flex-wrap",
        className,
      )}
    >
      {Array.from(selectedValues)
        .filter((value) => items.has(value) || createdValues.has(value))
        .map((value) => (
          <Badge
            variant="secondary"
            data-selected-item
            className={cn(
              "group/badge flex items-center gap-1 transition",
              "active:scale-95",
            )}
            key={value}
            onClick={
              clickToRemove ?
                (event) => {
                  event.stopPropagation();
                  toggleValue(value);
                }
              : undefined
            }
          >
            {items.has(value) ?
              items.get(value)
            : (formatValue?.(value) ?? value)}
            {clickToRemove && (
              <XIcon className="size-2.5 stroke-3 opacity-50 transition group-hover/badge:opacity-100" />
            )}
          </Badge>
        ))}
      <Badge
        variant="secondary"
        ref={overflowRef}
        className={cn((overflowAmount <= 0 || shouldWrap) && "hidden")}
      >
        +{overflowAmount}
      </Badge>
    </div>
  );
};

interface MultiSelectContentProps
  extends Omit<ComponentProps<typeof Command>, "children"> {
  /**
   * Enable or disable the search input. Accepts three possible values:
   * - `true`: shows a search input with default placeholder and empty message.
   * - `false`: disables the search input.
   * - `object`: allows customizing the `placeholder` and `emptyMessage`.
   *
   * @default true
   */
  search?: boolean | { placeholder?: string; emptyMessage?: string };
  /**
   * Enable creation of new options from the search term. Accepts three possible values:
   * - `true`: enables the create option with default behavior.
   * - `false`: disables the create option.
   * - `object`: allows customizing via `onCreateOption` callback and `render` function.
   *
   * Created values are added to the selection. They stay in the list (formatted with
   * {@link MultiSelectProps#formatValue|formatValue}) until a matching `MultiSelectItem` is rendered,
   * so they can be deselected and selected again. Requires the search input.
   *
   * @default false
   */
  create?: boolean | MultiSelectCreateProp;
  children: ReactNode;
}

interface MultiSelectCreateProp {
  /**
   * Callback fired when a new option is created.
   * @param value - The value of the newly created option
   */
  onCreateOption?: (value: string) => void;
  /**
   * Function to customize how the "create" option appears in the list.
   * @param search - The current search term
   * @returns ReactNode to display
   */
  render?: (search: string) => ReactNode;
}

/**
 * Transform the {@link MultiSelectContentProps#search|search} prop into a normalized object with default values for
 * placeholder and emptyMessage. Returns null if search is false.
 */
const normalizeSearchProp = (search: MultiSelectContentProps["search"]) => {
  const defaultSearchParams = {
    placeholder: "Search...",
    emptyMessage: "No results found.",
  };

  if (isUndefined(search)) return defaultSearchParams;
  if (isBoolean(search)) {
    if (search) return defaultSearchParams;
    return null;
  }

  return {
    placeholder: search.placeholder ?? defaultSearchParams.placeholder,
    emptyMessage: search.emptyMessage ?? defaultSearchParams.emptyMessage,
  };
};

/**
 * Transform the {@link MultiSelectContentProps#create|create} prop into a normalized object.
 * @returns Normalized create object, null if create is false.
 */
const normalizeCreateProp = (create: MultiSelectContentProps["create"]) => {
  if (isUndefined(create) || create === false) return null;
  if (create === true) return {};
  return create;
};

/**
 * Unique cmdk value used internally to identify the "create new option" item.
 * @internal
 */
const multiSelectCreateValue = "CREATE-NEW-OPTION:multi-select";

/**
 * Popover content that renders the `Command`-based searchable list of items.
 *
 * @example
 * ```tsx
 * <MultiSelectContent search={{ placeholder: "Search fruits...", emptyMessage: "Nothing found" }}>
 *   <MultiSelectGroup>
 *     <MultiSelectItem value="apple">Apple</MultiSelectItem>
 *   </MultiSelectGroup>
 * </MultiSelectContent>
 * ```
 *
 * @example
 * ```tsx
 * // Without search field
 * <MultiSelectContent search={false}>
 *   <MultiSelectItem value="a">A</MultiSelectItem>
 * </MultiSelectContent>
 * ```
 *
 * @example
 * ```tsx
 * // With create option, customizing the label
 * <MultiSelectContent create={{ render: (search) => `Add "${search}"` }}>
 *   <MultiSelectItem value="a">A</MultiSelectItem>
 * </MultiSelectContent>
 * ```
 */
export const MultiSelectContent = ({
  search = true,
  create,
  children,
  filter,
  ...props
}: MultiSelectContentProps) => {
  const searchObject = normalizeSearchProp(search);
  // Creating options needs a search term to create from
  const createObject = searchObject ? normalizeCreateProp(create) : null;
  return (
    <>
      {/* Render a hidden list of children, so the useEffect on the MultiSelectItem fires */}
      <div className="hidden" aria-hidden="true">
        <Command aria-hidden="true" tabIndex={-1}>
          <CommandList aria-hidden="true" tabIndex={-1}>
            {children}
          </CommandList>
        </Command>
      </div>
      <PopoverContent className="min-w-[var(--radix-popover-trigger-width)] !p-0">
        <Command
          {...props}
          filter={
            createObject ?
              (value, searchTerm, keywords) => {
                // Keep the create option visible for any search term
                if (value === multiSelectCreateValue) return 0.0001;
                return (filter ?? defaultFilter)(value, searchTerm, keywords);
              }
            : filter
          }
        >
          {searchObject ?
            <CommandInput placeholder={searchObject.placeholder} />
          : <button autoFocus className="sr-only" />}
          <CommandList>
            {searchObject && (
              <CommandEmpty>{searchObject.emptyMessage}</CommandEmpty>
            )}
            {children}
            {createObject && <MultiSelectCreateItem {...createObject} />}
          </CommandList>
        </Command>
      </PopoverContent>
    </>
  );
};

interface MultiSelectItemProps
  extends Omit<ComponentProps<typeof CommandItem>, "value"> {
  /**
   * The unique value for this item within the selection.
   */
  value: string;
  /**
   * Optional custom label to show in the trigger badge (different from the list label).
   */
  badgeLabel?: ReactNode;
  /**
   * Optional callback fired when this item is selected or deselected.
   */
  onSelect?: (value: string) => void;
}

/**
 * Selectable item within the list. Toggles inclusion in the selection.
 *
 * @example
 * ```tsx
 * <MultiSelectItem value="apple">Apple</MultiSelectItem>
 * ```
 *
 * @example
 * ```tsx
 * <MultiSelectItem value="us" badgeLabel={<span>United States</span>}>
 *   USA
 * </MultiSelectItem>
 * ```
 */
export const MultiSelectItem = ({
  value,
  children,
  badgeLabel,
  onSelect,
  ...props
}: MultiSelectItemProps) => {
  const { toggleValue, selectedValues, onItemAdded } = useMultiSelectContext();
  const isSelected = selectedValues.has(value);

  useEffect(() => {
    onItemAdded(value, badgeLabel ?? children);
  }, [value, children, onItemAdded, badgeLabel]);

  return (
    <CommandItem
      {...props}
      onSelect={() => {
        toggleValue(value);
        onSelect?.(value);
      }}
    >
      <CheckIcon
        className={cn("size-4", isSelected ? "opacity-100" : "opacity-0")}
      />
      {children}
    </CommandItem>
  );
};

/**
 * Group wrapper for grouping related `MultiSelectItem`s under a heading.
 *
 * @example
 * ```tsx
 * <MultiSelectGroup heading="Fruits">
 *   <MultiSelectItem value="apple">Apple</MultiSelectItem>
 * </MultiSelectGroup>
 * ```
 */
export const MultiSelectGroup = (
  props: ComponentProps<typeof CommandGroup>,
) => <CommandGroup {...props} />;

/**
 * Visual separator between groups or sections in the list.
 *
 * @example
 * ```tsx
 * <>
 *   <MultiSelectGroup heading="A" />
 *   <MultiSelectSeparator />
 *   <MultiSelectGroup heading="B" />
 * </>
 * ```
 */
export const MultiSelectSeparator = (
  props: ComponentProps<typeof CommandSeparator>,
) => <CommandSeparator {...props} />;

interface MultiSelectCreateItemProps extends MultiSelectCreateProp {}

/**
 * Component that renders created options and the "create new option" item when the create feature is enabled.
 * Rendered automatically by {@link MultiSelectContent} when its `create` prop is set.
 */
export const MultiSelectCreateItem = ({
  onCreateOption,
  render,
}: MultiSelectCreateItemProps) => {
  const search = useCommandState((state) => state.search).trim();
  const {
    createValue,
    createdValues,
    items,
    formatValue,
    selectedValues,
    toggleValue,
  } = useMultiSelectContext();

  const createdOptions = Array.from(createdValues).filter(
    (value) => !items.has(value),
  );
  const canCreate =
    search !== "" && !items.has(search) && !createdValues.has(search);

  return (
    <>
      {createdOptions.map((value) => (
        // Explicit cmdk value: these items mount while a search is active,
        // so cmdk cannot rely on reading their text content
        <CommandItem
          key={value}
          value={value}
          onSelect={() => toggleValue(value)}
        >
          <CheckIcon
            className={cn(
              "size-4",
              selectedValues.has(value) ? "opacity-100" : "opacity-0",
            )}
          />
          {formatValue?.(value) ?? value}
        </CommandItem>
      ))}
      {canCreate && (
        <CommandItem
          value={multiSelectCreateValue}
          onSelect={() => {
            createValue(search);
            onCreateOption?.(search);
          }}
        >
          <CheckIcon className="size-4 opacity-0" />
          {render?.(search) ?? `Create "${search}"`}
        </CommandItem>
      )}
    </>
  );
};
