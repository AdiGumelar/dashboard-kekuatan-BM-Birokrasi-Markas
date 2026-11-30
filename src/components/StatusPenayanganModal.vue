<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import {
  Tv,
  X,
  Search,
  Building2,
  User,
  Clock,
  Sparkles,
  MapPin,
  FileSpreadsheet,
  Loader2
} from '@lucide/vue'
import { useDashboardData } from '../composables/useDashboardData'
import { useAuth } from '../composables/useAuth'
import { exportStatusPenayanganToExcel } from '../utils/exportExcel'

const {
  isStatusPenayanganModalOpen,
  closeStatusPenayanganModal,
  kabupatenPenayanganList
} = useDashboardData()

const { isPt, isAm, currentPtCode, currentPtInfo, currentAmCode } = useAuth()

const statusTab = ref('all') // 'all' | 'tayang' | 'proses' | 'belum'
const searchModal = ref('')
const isExporting = ref(false)

const countTotal = computed(() => kabupatenPenayanganList.value.length)
const countTayang = computed(() => kabupatenPenayanganList.value.filter(k => k.statusPenayanganMeta.isTayang).length)
const countProses = computed(() => kabupatenPenayanganList.value.filter(k => k.statusPenayanganMeta.isProses).length)
const countBelum = computed(() => kabupatenPenayanganList.value.filter(k => k.statusPenayanganMeta.isBelumTayang).length)

const displayedList = computed(() => {
  let list = kabupatenPenayanganList.value

  if (statusTab.value === 'tayang') {
    list = list.filter(k => k.statusPenayanganMeta.isTayang)
  } else if (statusTab.value === 'proses') {
    list = list.filter(k => k.statusPenayanganMeta.isProses)
  } else if (statusTab.value === 'belum') {
    list = list.filter(k => k.statusPenayanganMeta.isBelumTayang)
  }

  if (searchModal.value.trim()) {
    const q = searchModal.value.toLowerCase().trim()
    list = list.filter(k =>
      k.kabupaten.toLowerCase().includes(q) ||
      k.namaBo.toLowerCase().includes(q) ||
      k.kodeBo.toLowerCase().includes(q) ||
      k.am.toLowerCase().includes(q) ||
      k.namaBm.toLowerCase().includes(q) ||
      (k.provinsi && k.provinsi.toLowerCase().includes(q))
    )
  }

  return list
})

async function handleExportExcel() {
  if (displayedList.value.length === 0 || isExporting.value) return
  isExporting.value = true

  try {
    const scopeLabel = isPt.value
      ? (currentPtInfo.value?.code || currentPtCode.value || 'PT')
      : isAm.value
      ? (currentAmCode.value || 'AM')
      : 'Nasional'

    const tabLabelMap = {
      all: 'Semua',
      tayang: 'Sudah Tayang',
      proses: 'Proses',
      belum: 'Belum Tayang'
    }

    await exportStatusPenayanganToExcel({
      rows: displayedList.value,
      summary: {
        total: countTotal.value,
        tayang: countTayang.value,
        proses: countProses.value,
        belum: countBelum.value
      },
      scopeLabel,
      filterTabLabel: tabLabelMap[statusTab.value] || 'Semua',
      searchQuery: searchModal.value
    })
  } catch (err) {
    console.error('Gagal mengekspor Excel Status Penayangan:', err)
  } finally {
    isExporting.value = false
  }
}

function handleKeyDown(e) {
  if (e.key === 'Escape' && isStatusPenayanganModalOpen.value) {
    closeStatusPenayanganModal()
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeyDown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeyDown)
})
</script>

<template>
  <div
    v-if="isStatusPenayanganModalOpen"
    class="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-3 sm:p-6"
  >
    <!-- Backdrop overlay -->
    <div
      @click="closeStatusPenayanganModal"
      class="fixed inset-0 bg-slate-950/70 backdrop-blur-xs transition-opacity animate-fade-in"
    ></div>

    <!-- Modal Card Container -->
    <div class="relative bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-4xl w-full overflow-hidden z-10 flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95 duration-150">
      <!-- Modal Header -->
      <div class="relative bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white p-5 sm:p-6 flex items-start justify-between gap-4 shrink-0">
        <div class="flex items-center space-x-3.5">
          <div class="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center justify-center shadow-lg shadow-emerald-500/10 shrink-0">
            <Tv class="w-6 h-6" />
          </div>
          <div>
            <div class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/10 backdrop-blur-md text-[11px] font-semibold text-emerald-200 mb-1 border border-white/10">
              <Sparkles class="w-3 h-3 text-emerald-300" />
              <span>Rekapitulasi Wilayah Tayang</span>
            </div>
            <h3 class="text-lg sm:text-xl font-extrabold tracking-tight text-white leading-tight">
              Daftar Wilayah Status Penayangan
            </h3>
            <p class="text-xs text-slate-300 mt-0.5">
              Menampilkan {{ countTotal }} kabupaten/kota yang telah memiliki data status penayangan di spreadsheet.
            </p>
          </div>
        </div>

        <button
          @click="closeStatusPenayanganModal"
          title="Tutup dialog (Esc)"
          class="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
        >
          <X class="w-5 h-5" />
        </button>
      </div>

      <!-- Toolbar: Tabs, Search & Export -->
      <div class="p-4 sm:p-5 border-b border-slate-200/80 bg-slate-50/70 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 shrink-0">
        <!-- Quick Status Tabs -->
        <div class="flex items-center gap-1.5 p-1 bg-slate-200/70 rounded-xl text-xs font-semibold overflow-x-auto">
          <button
            type="button"
            @click="statusTab = 'all'"
            :class="[
              'px-3 py-1.5 rounded-lg transition-all cursor-pointer whitespace-nowrap',
              statusTab === 'all'
                ? 'bg-white text-slate-900 shadow-2xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            ]"
          >
            Semua ({{ countTotal }})
          </button>

          <button
            type="button"
            @click="statusTab = 'tayang'"
            :class="[
              'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer whitespace-nowrap',
              statusTab === 'tayang'
                ? 'bg-emerald-600 text-white shadow-2xs font-bold'
                : 'text-emerald-700 hover:bg-emerald-50'
            ]"
          >
            <span class="w-1.5 h-1.5 rounded-full" :class="statusTab === 'tayang' ? 'bg-white' : 'bg-emerald-500'"></span>
            <span>Sudah Tayang ({{ countTayang }})</span>
          </button>

          <button
            type="button"
            @click="statusTab = 'proses'"
            :class="[
              'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer whitespace-nowrap',
              statusTab === 'proses'
                ? 'bg-amber-500 text-white shadow-2xs font-bold'
                : 'text-amber-800 hover:bg-amber-50'
            ]"
          >
            <span class="w-1.5 h-1.5 rounded-full" :class="statusTab === 'proses' ? 'bg-white' : 'bg-amber-500'"></span>
            <span>Proses ({{ countProses }})</span>
          </button>

          <button
            type="button"
            @click="statusTab = 'belum'"
            :class="[
              'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer whitespace-nowrap',
              statusTab === 'belum'
                ? 'bg-rose-600 text-white shadow-2xs font-bold'
                : 'text-rose-700 hover:bg-rose-50'
            ]"
          >
            <span class="w-1.5 h-1.5 rounded-full" :class="statusTab === 'belum' ? 'bg-white' : 'bg-rose-500'"></span>
            <span>Belum Tayang ({{ countBelum }})</span>
          </button>
        </div>

        <!-- Search Input & Export Button -->
        <div class="flex items-center gap-2 w-full lg:w-auto">
          <div class="relative flex-1 lg:w-56">
            <Search class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              v-model="searchModal"
              type="text"
              placeholder="Cari kabupaten, BO, BM..."
              class="w-full pl-9 pr-3 py-1.5 text-xs bg-white text-slate-800 placeholder-slate-400 rounded-xl border border-slate-200 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-hidden transition-all shadow-2xs"
            />
          </div>

          <button
            type="button"
            @click="handleExportExcel"
            :disabled="displayedList.length === 0 || isExporting"
            title="Export data status penayangan ke file Excel (.xlsx)"
            class="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed rounded-xl transition-all cursor-pointer shadow-2xs shrink-0 whitespace-nowrap"
          >
            <Loader2 v-if="isExporting" class="w-3.5 h-3.5 animate-spin" />
            <FileSpreadsheet v-else class="w-3.5 h-3.5" />
            <span>{{ isExporting ? 'Memproses...' : 'Export Excel' }}</span>
          </button>
        </div>
      </div>

      <!-- Table Body (Scrollable) -->
      <div class="flex-1 overflow-y-auto">
        <div v-if="displayedList.length > 0">
          <table class="w-full text-left border-collapse text-xs">
            <thead class="sticky top-0 bg-slate-100/95 backdrop-blur-xs text-slate-600 font-bold uppercase tracking-wider text-[10px] border-b border-slate-200 z-10 shadow-2xs">
              <tr>
                <th class="py-3 px-4 w-12 text-center">No</th>
                <th class="py-3 px-4">Kabupaten / Kota</th>
                <th class="py-3 px-4">Provinsi</th>
                <th class="py-3 px-4">Branch Office (BO)</th>
                <th class="py-3 px-4">Status Penayangan</th>
                <th class="py-3 px-4">Terakhir Diupdate</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr
                v-for="(item, index) in displayedList"
                :key="item.kabId + '_' + item.kodeBo"
                class="hover:bg-slate-50/80 transition-colors group"
              >
                <!-- No -->
                <td class="py-3 px-4 text-center font-mono text-slate-400">
                  {{ index + 1 }}
                </td>

                <!-- Kabupaten / Kota & BM -->
                <td class="py-3 px-4 font-semibold text-slate-900">
                  <div class="leading-tight">
                    <span class="text-xs font-bold block group-hover:text-indigo-600 transition-colors">
                      {{ item.kabupaten }}
                    </span>
                    <span v-if="item.namaBm && item.namaBm !== '-'" class="text-[11px] font-normal text-slate-500 flex items-center gap-1 mt-0.5">
                      <User class="w-3 h-3 text-slate-400 shrink-0" />
                      <span>BM: {{ item.namaBm }}</span>
                    </span>
                  </div>
                </td>

                <!-- Provinsi -->
                <td class="py-3 px-4 text-slate-600">
                  <span class="inline-flex items-center gap-1 text-[11px]">
                    <MapPin class="w-3 h-3 text-slate-400 shrink-0" />
                    <span>{{ item.provinsi || '-' }}</span>
                  </span>
                </td>

                <!-- BO & AM -->
                <td class="py-3 px-4 text-slate-700">
                  <div class="leading-tight">
                    <span class="font-bold text-slate-800 block text-[11px]">{{ item.namaBo }}</span>
                    <span class="text-[10px] text-slate-400 block font-mono">{{ item.kodeBo }} &bull; {{ item.am }}</span>
                  </div>
                </td>

                <!-- Status Penayangan Badge -->
                <td class="py-3 px-4">
                  <span
                    :class="[
                      'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-bold border text-[11px] shadow-2xs',
                      item.statusPenayanganMeta.badgeClass
                    ]"
                  >
                    <span :class="['w-1.5 h-1.5 rounded-full', item.statusPenayanganMeta.indicatorClass]"></span>
                    <span>{{ item.statusPenayanganMeta.label }}</span>
                  </span>
                </td>

                <!-- Terakhir Diupdate -->
                <td class="py-3 px-4 text-slate-500 font-mono text-[11px]">
                  <span v-if="item.penayanganTerakhirDiupdate" class="inline-flex items-center gap-1">
                    <Clock class="w-3 h-3 text-slate-400" />
                    <span>{{ item.penayanganTerakhirDiupdate }}</span>
                  </span>
                  <span v-else class="text-slate-300">-</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Empty State -->
        <div v-else class="text-center py-16 px-4">
          <div class="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
            <Search class="w-6 h-6" />
          </div>
          <p class="text-sm font-bold text-slate-700">Tidak ada wilayah yang cocok</p>
          <p class="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
            Tidak ditemukan kabupaten yang cocok dengan filter atau kata kunci pencarian Anda.
          </p>
        </div>
      </div>

      <!-- Modal Footer -->
      <div class="p-4 border-t border-slate-200/80 bg-slate-50 flex items-center justify-between text-xs text-slate-500 shrink-0">
        <span>Menampilkan <strong class="text-slate-800">{{ displayedList.length }}</strong> dari <strong class="text-slate-800">{{ countTotal }}</strong> wilayah terdata</span>
        <button
          @click="closeStatusPenayanganModal"
          class="px-4 py-1.5 font-semibold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl transition-colors cursor-pointer shadow-2xs"
        >
          Tutup
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
@keyframes fadeIn {
  from { opacity: 0; transform: scale(0.98); }
  to { opacity: 1; transform: scale(1); }
}

.animate-fade-in {
  animation: fadeIn 0.15s ease-out forwards;
}
</style>

