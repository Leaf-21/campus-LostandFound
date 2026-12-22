<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { EyeOff, RotateCcw, Search, ShieldCheck } from 'lucide-vue-next'
import StatusBadge from '@/components/StatusBadge.vue'
import LoadingSkeleton from '@/components/LoadingSkeleton.vue'
import ErrorState from '@/components/ErrorState.vue'
import EmptyState from '@/components/EmptyState.vue'
import { getAdminPosts, hidePost, restorePost } from '@/api/admin'
import { errorMessage, avatarText, formatDateTime } from '@/utils/format'
import { POST_TYPE_LABEL } from '@/utils/constants'
import type { Post, PostStatus } from '@/types'

const router = useRouter()

const STATUS_CHIPS: { value: string; label: string }[] = [
  { value: '', label: '全部' },
  { value: 'OPEN', label: '开放中' },
  { value: 'PROCESSING', label: '处理中' },
  { value: 'RESOLVED', label: '已完成' },
  { value: 'CLOSED', label: '已关闭' },
  { value: 'HIDDEN', label: '已隐藏' }
]

const tab = reactive({
  list: [] as Post[],
  page: 1,
  pageSize: 10,
  total: 0,
  totalPages: 0,
  status: '',
  keyword: '',
  loading: false,
  error: '',
  loaded: false
})

const busyId = ref<string | null>(null)

async function fetchList() {
  tab.loading = true
  tab.error = ''
  try {
    const res = await getAdminPosts({
      keyword: tab.keyword || undefined,
      status: (tab.status || undefined) as PostStatus | undefined,
      page: tab.page,
      pageSize: tab.pageSize
    })
    tab.list = res.items
    tab.total = res.total
    tab.totalPages = res.totalPages
  } catch (e) {
    tab.error = errorMessage(e)
  } finally {
    tab.loading = false
    tab.loaded = true
  }
}

function setStatus(s: string) {
  if (tab.status === s) return
  tab.status = s
  if (tab.page !== 1) tab.page = 1
  else void fetchList()
}

function search() {
  if (tab.page !== 1) tab.page = 1
  else void fetchList()
}

async function onHide(post: Post, reason?: string) {
  busyId.value = post.id
  try {
    await hidePost(post.id, reason)
    ElMessage.success('信息已隐藏')
    await fetchList()
  } catch (e) {
    ElMessage.error(errorMessage(e))
  } finally {
    busyId.value = null
  }
}

async function handleHide(post: Post) {
  let reason = ''
  try {
    const res = await ElMessageBox.prompt(
      `隐藏后「${post.title}」将对所有同学不可见，请填写处理原因以便追溯。`,
      '隐藏信息',
      {
        type: 'warning',
        confirmButtonText: '确认隐藏',
        cancelButtonText: '取消',
        inputPlaceholder: '如：涉及同学隐私，需下线处理',
        inputValidator: (v: string) => (v && v.trim() ? true : '请填写隐藏原因')
      }
    )
    reason = res.value.trim()
  } catch {
    return
  }
  await onHide(post, reason)
}

async function onRestore(post: Post) {
  try {
    await ElMessageBox.confirm(`确定恢复「${post.title}」吗？将还原为隐藏前的状态。`, '恢复信息', {
      type: 'info',
      confirmButtonText: '恢复',
      cancelButtonText: '取消'
    })
  } catch {
    return
  }
  busyId.value = post.id
  try {
    await restorePost(post.id)
    ElMessage.success('信息已恢复')
    await fetchList()
  } catch (e) {
    ElMessage.error(errorMessage(e))
  } finally {
    busyId.value = null
  }
}

onMounted(() => {
  void fetchList()
})
</script>

<template>
  <div class="page-container admin-page">
    <div class="admin-head">
      <div>
        <h1><ShieldCheck :size="22" class="admin-head__icon" />信息管理</h1>
        <p class="admin-head__sub">查看全部信息（含已隐藏），处理违规内容，维护平台秩序。</p>
      </div>
      <span class="admin-head__badge">管理员</span>
    </div>

    <div class="admin-toolbar">
      <div class="admin-chips">
        <button
          v-for="chip in STATUS_CHIPS"
          :key="chip.value"
          type="button"
          class="me-chip"
          :class="{ 'is-active': tab.status === chip.value }"
          @click="setStatus(chip.value)"
        >
          {{ chip.label }}
        </button>
      </div>
      <el-input
        v-model="tab.keyword"
        class="admin-search"
        placeholder="搜索标题或发布者"
        clearable
        @keyup.enter="search"
        @clear="search"
      >
        <template #append>
          <el-button @click="search"><Search :size="15" />搜索</el-button>
        </template>
      </el-input>
    </div>

    <LoadingSkeleton v-if="tab.loading && !tab.list.length" variant="list" :count="4" />
    <ErrorState v-else-if="tab.error" :message="tab.error" @retry="fetchList" />
    <EmptyState
      v-else-if="!tab.list.length"
      title="没有匹配的信息"
      description="换个状态或关键词试试。"
    />
    <div v-else class="admin-list" :class="{ 'is-refreshing': tab.loading }">
      <div v-for="post in tab.list" :key="post.id" class="admin-row">
        <el-avatar :size="40" :src="post.images?.[0] ?? undefined" class="admin-row__img">
          {{ avatarText(post.title) }}
        </el-avatar>
        <div class="admin-row__body">
          <div class="admin-row__title-line">
            <router-link :to="`/posts/${post.id}`" class="admin-row__title">{{ post.title }}</router-link>
            <span class="type-tag" :class="post.postType === 'LOST' ? 'type-tag--lost' : 'type-tag--found'">
              {{ POST_TYPE_LABEL[post.postType] }}
            </span>
            <StatusBadge :status="post.status" variant="post" :post-type="post.postType" />
          </div>
          <p class="admin-row__meta">
            {{ post.publisher.nickname }} · 发布于 {{ formatDateTime(post.createdAt) }}
            · 申请 {{ post.applicationCount }} 条
          </p>
        </div>
        <div class="admin-row__ops">
          <el-button
            v-if="post.status !== 'HIDDEN'"
            type="danger"
            plain
            size="small"
            :loading="busyId === post.id"
            @click="handleHide(post)"
          >
            <EyeOff :size="13" />隐藏
          </el-button>
          <el-button
            v-else
            type="success"
            plain
            size="small"
            :loading="busyId === post.id"
            @click="onRestore(post)"
          >
            <RotateCcw :size="13" />恢复
          </el-button>
        </div>
      </div>
    </div>

    <el-pagination
      v-if="tab.totalPages > 1"
      v-model:current-page="tab.page"
      :page-size="tab.pageSize"
      :total="tab.total"
      layout="prev, pager, next, total"
      background
      class="admin-pagination"
    />
  </div>
</template>

<style lang="scss" scoped>
.admin-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
  margin-bottom: 20px;

  h1 {
    font-size: 24px;
  }
}

.admin-head__icon {
  vertical-align: -4px;
  margin-right: 6px;
  color: var(--color-primary);
}

.admin-head__sub {
  margin-top: 6px;
  font-size: 14px;
  color: var(--color-text-secondary);
}

.admin-head__badge {
  flex-shrink: 0;
  padding: 4px 12px;
  border-radius: 999px;
  background: var(--color-primary);
  color: #fff;
  font-size: 12px;
  font-weight: 600;
}

.admin-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;
  margin-bottom: 16px;
}

.admin-chips {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.me-chip {
  padding: 5px 14px;
  border: 1px solid var(--color-border);
  border-radius: 999px;
  background: #fff;
  color: var(--color-text-secondary);
  font-size: 13px;
  cursor: pointer;
  transition: border-color 0.2s ease, color 0.2s ease, background 0.2s ease;

  &:hover {
    border-color: var(--color-primary);
    color: var(--color-primary);
  }

  &.is-active {
    border-color: var(--color-primary);
    background: var(--color-primary-light);
    color: var(--color-primary);
    font-weight: 600;
  }
}

.admin-search {
  width: 300px;

  @media (max-width: 640px) {
    width: 100%;
  }
}

.admin-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  transition: opacity 0.2s ease;

  &.is-refreshing {
    opacity: 0.55;
    pointer-events: none;
  }
}

.admin-row {
  display: flex;
  align-items: center;
  gap: 14px;
  background: #fff;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-card);
  padding: 14px 18px;

  @media (max-width: 640px) {
    flex-wrap: wrap;
  }
}

.admin-row__img {
  flex-shrink: 0;
  --el-avatar-background-color: var(--color-primary-light);
  color: var(--color-primary);
  font-weight: 700;
}

.admin-row__body {
  flex: 1;
  min-width: 0;
}

.admin-row__title-line {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.admin-row__title {
  font-size: 15px;
  font-weight: 600;
  color: var(--color-text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  &:hover {
    color: var(--color-primary);
  }
}

.admin-row__meta {
  margin-top: 4px;
  font-size: var(--fs-helper);
  color: var(--color-text-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.admin-row__ops {
  flex-shrink: 0;

  :deep(svg) {
    margin-right: 4px;
    vertical-align: -2px;
  }
}

.admin-pagination {
  margin-top: 18px;
  justify-content: center;
}

.type-tag {
  flex-shrink: 0;
  padding: 2px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;

  &--lost {
    background: #fdeaea;
    color: #b3261e;
  }

  &--found {
    background: var(--color-primary-light);
    color: var(--color-primary);
  }
}
</style>
