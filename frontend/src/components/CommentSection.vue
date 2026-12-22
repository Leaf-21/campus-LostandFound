<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { MessageCircle, Send, Trash2 } from 'lucide-vue-next'
import LoadingSkeleton from '@/components/LoadingSkeleton.vue'
import ErrorState from '@/components/ErrorState.vue'
import EmptyState from '@/components/EmptyState.vue'
import { createComment, deleteComment, getComments } from '@/api/comments'
import { useAuthStore } from '@/stores/auth'
import { avatarText, errorMessage, formatDateTime } from '@/utils/format'
import type { Comment } from '@/types'

const props = defineProps<{ postId: string }>()

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const comments = ref<Comment[]>([])
const loading = ref(false)
const error = ref('')

const draft = ref('')
const submitting = ref(false)
const deletingId = ref<string | null>(null)

const isAdmin = computed(() => auth.isAdmin)

/** 与后端契约一致：评论 2–500 字 */
const MAX_LEN = 500

async function loadComments() {
  loading.value = true
  error.value = ''
  try {
    comments.value = await getComments(props.postId)
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}

function goLogin() {
  router.push({ path: '/login', query: { redirect: route.fullPath } })
}

async function submit() {
  const content = draft.value.trim()
  if (!content) {
    ElMessage.warning('先写点内容再发布')
    return
  }
  if (content.length < 2) {
    ElMessage.warning('评论至少 2 个字')
    return
  }
  if (content.length > MAX_LEN) {
    ElMessage.warning(`评论最多 ${MAX_LEN} 字`)
    return
  }
  submitting.value = true
  try {
    await createComment(props.postId, content)
    ElMessage.success('评论已发布')
    draft.value = ''
    await loadComments()
  } catch (e) {
    ElMessage.error(errorMessage(e))
  } finally {
    submitting.value = false
  }
}

function canDelete(c: Comment) {
  return auth.user && (c.author.id === auth.user.id || isAdmin.value)
}

async function remove(c: Comment) {
  try {
    await ElMessageBox.confirm('确定删除这条评论吗？删除后不可恢复。', '删除评论', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消'
    })
  } catch {
    return
  }
  deletingId.value = c.id
  try {
    await deleteComment(c.id)
    ElMessage.success('评论已删除')
    await loadComments()
  } catch (e) {
    ElMessage.error(errorMessage(e))
  } finally {
    deletingId.value = null
  }
}

onMounted(() => {
  void loadComments()
})
</script>

<template>
  <section class="section comment-section">
    <div class="section-head">
      <div>
        <h2><MessageCircle :size="17" class="section-head__icon" />评论交流</h2>
        <p class="section-sub">共 {{ comments.length }} 条，可以在这里补充线索或联系发布者</p>
      </div>
    </div>

    <!-- 发表区 -->
    <div v-if="auth.isLoggedIn" class="comment-form">
      <el-input
        v-model="draft"
        type="textarea"
        :rows="3"
        maxlength="500"
        show-word-limit
        placeholder="补充线索、描述特征或约见面地点……"
      />
      <div class="comment-form__bar">
        <el-button type="primary" round :loading="submitting" @click="submit">
          <Send :size="14" class="comment-form__send" />发布评论
        </el-button>
      </div>
    </div>
    <div v-else class="comment-login-hint">
      <span>登录后可以参与评论交流</span>
      <el-button type="primary" link @click="goLogin">去登录</el-button>
    </div>

    <!-- 列表 -->
    <LoadingSkeleton v-if="loading" variant="list" :count="2" />
    <ErrorState v-else-if="error" :message="error" @retry="loadComments" />
    <EmptyState
      v-else-if="!comments.length"
      title="还没有评论"
      description="成为第一个留言的人，帮失主多一条线索。"
    />
    <ul v-else class="comment-list">
      <li v-for="c in comments" :key="c.id" class="comment-item">
        <el-avatar :size="36" :src="c.author.avatarUrl ?? undefined">
          {{ avatarText(c.author.nickname) }}
        </el-avatar>
        <div class="comment-item__body">
          <div class="comment-item__meta">
            <strong>{{ c.author.nickname }}</strong>
            <span>{{ formatDateTime(c.createdAt) }}</span>
            <el-button
              v-if="canDelete(c)"
              type="danger"
              link
              size="small"
              :loading="deletingId === c.id"
              @click="remove(c)"
            >
              <Trash2 :size="13" />删除
            </el-button>
          </div>
          <p class="comment-item__content">{{ c.content }}</p>
        </div>
      </li>
    </ul>
  </section>
</template>

<style lang="scss" scoped>
.section-head__icon {
  vertical-align: -3px;
  margin-right: 6px;
  color: var(--color-primary);
}

.comment-form {
  background: #fff;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-card);
  padding: 16px 18px;

  :deep(.el-textarea__inner) {
    border-radius: var(--radius-control);
  }
}

.comment-form__bar {
  display: flex;
  justify-content: flex-end;
  margin-top: 10px;
}

.comment-form__send {
  margin-right: 6px;
  vertical-align: -2px;
}

.comment-login-hint {
  display: flex;
  align-items: center;
  gap: 8px;
  background: var(--color-primary-light);
  border-radius: var(--radius-control);
  padding: 12px 16px;
  font-size: 14px;
  color: var(--color-text-secondary);
}

.comment-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.comment-item {
  display: flex;
  gap: 12px;
  background: #fff;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-card);
  padding: 16px 18px;

  :deep(.el-avatar) {
    background: var(--color-primary-light);
    color: var(--color-primary);
    font-weight: 700;
    flex-shrink: 0;
  }
}

.comment-item__body {
  flex: 1;
  min-width: 0;
}

.comment-item__meta {
  display: flex;
  align-items: center;
  gap: 10px;

  strong {
    font-size: 14px;
  }

  span {
    font-size: var(--fs-helper);
    color: var(--color-text-secondary);
  }

  .el-button {
    margin-left: auto;
    font-size: var(--fs-helper);
  }
}

.comment-item__content {
  margin-top: 6px;
  font-size: 14px;
  line-height: 1.8;
  color: var(--color-text);
  white-space: pre-wrap;
  word-break: break-word;
}
</style>
