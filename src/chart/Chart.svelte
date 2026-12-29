<script lang="ts">
  import { chartAttachment } from '@candlespan/svelte'
  import type { Options } from './demo.ts'

  let { first }: { first: Options } = $props()
  let options = $state.raw(first)
  export const update = (next: Options) => (options = next)
  const { attach } = chartAttachment(() => options)
</script>

<div style="height: 100%" {@attach attach}></div>
