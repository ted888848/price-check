<template>
  <div>
    <ElSelect
      v-model="<any>selectedValue"
      :multiple="props.multiple"
      :disabled="props.disabled"
      :filterable="props.filterable"
      :clearable="props.clearable"
      :value-key="String(props.valueKey ?? props.optionValueKey)"
      :show-arrow="false"
      :popper-options="popperOptions"
      placeholder=""
      @change="handleSelectChange"
    >
      <template #label="{ label }">
        <div class="text-black" :class="{ 'text-center': props.centerLabel }">
          {{ label }}
        </div>
      </template>

      <ElOption v-for="(option, index) in props.options" :key="index" :label="option[props.labelKey]" :value="option">
        <div :class="{ 'text-center': props.centerLabel }">
          {{ option[props.labelKey] }}
        </div>
      </ElOption>
    </ElSelect>
  </div>
</template>

<script
  setup
  lang="ts"
  generic="T extends Record<string, any>, OptionValueKey extends keyof T | undefined = undefined, Multiple extends boolean = false"
>
import { ElOption, ElSelect } from "element-plus";
import { ref, watch } from "vue";

type ModelValue = OptionValueKey extends keyof T ? T[OptionValueKey] : T;
type ModelValueForMode = Multiple extends true ? ModelValue[] : ModelValue;
type SelectedOption = (Multiple extends true ? T[] : T) | undefined;

type Props = {
  options?: T[];
  clearable?: boolean;
  multiple?: Multiple;
  modelValue?: ModelValueForMode;
  centerLabel?: boolean;
  disabled?: boolean;
  filterable?: boolean;
  labelKey?: keyof T;
  valueKey?: keyof T;
  optionValueKey?: OptionValueKey;
};

const props = withDefaults(defineProps<Props>(), {
  centerLabel: true,
  labelKey: "label" as any,
  clearable: false,
  disabled: false,
  filterable: false,
  multiple: false as any,
});

const popperOptions = {
  modifiers: [
    {
      name: "offset",
      options: {
        offset: [0, 4],
      },
    },
  ],
};

function getModelValue(option: T): ModelValue {
  if (props.optionValueKey) {
    return option[props.optionValueKey] as ModelValue;
  }

  return option as ModelValue;
}

function isSameModelValue(option: T, modelValue: ModelValue): boolean {
  if (props.optionValueKey) {
    return option[props.optionValueKey] === modelValue;
  }

  if (props.valueKey) {
    return option[props.valueKey] === (modelValue as T)[props.valueKey];
  }

  return option === modelValue;
}

function getSelectedOption(modelValue: ModelValueForMode | undefined): SelectedOption {
  if (!props.options || (props.valueKey && !modelValue)) return undefined;

  if (props.multiple) {
    return props.options.filter((option) => (modelValue as ModelValue[]).some((value) => isSameModelValue(option, value))) as SelectedOption;
  }

  return props.options.find((option) => isSameModelValue(option, modelValue as ModelValue)) as SelectedOption;
}

const selectedValue = ref<SelectedOption>(getSelectedOption(props.modelValue));

watch(
  () => props.modelValue,
  (modelValue) => {
    selectedValue.value = getSelectedOption(modelValue);
  },
  { deep: true },
);

const emit = defineEmits<{
  (event: "update:modelValue", value: any): void;
}>();

function handleSelectChange(selected: any) {
  let modelValue: ModelValueForMode;

  if (!selected) {
    modelValue = selected;
  } else if (props.multiple) {
    modelValue = selected.map((option: T) => getModelValue(option)) as ModelValueForMode;
  } else {
    modelValue = getModelValue(selected) as ModelValueForMode;
  }

  emit("update:modelValue", modelValue);
}
</script>
