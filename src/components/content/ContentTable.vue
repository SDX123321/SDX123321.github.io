<script setup lang="ts">
defineProps<{
  caption?: string
  columns: string[]
  rows: (string | number)[][]
}>()
</script>

<template>
  <figure class="content-table-wrap eds-k-table-wrap">
    <figcaption v-if="caption" class="content-table-caption">{{ caption }}</figcaption>
    <div class="eds-table-scroll">
      <table class="eds-k-table">
        <thead>
          <tr>
            <th v-for="col in columns" :key="col" scope="col">{{ col }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, rIdx) in rows" :key="rIdx">
            <template v-for="(cell, cIdx) in row" :key="cIdx">
              <th v-if="cIdx === 0" scope="row">{{ cell }}</th>
              <td v-else>{{ cell }}</td>
            </template>
          </tr>
        </tbody>
      </table>
    </div>
  </figure>
</template>
