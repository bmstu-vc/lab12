import { makeAutoObservable, runInAction } from "mobx"
import type { SessionUser } from "../lib/contracts"
import { clearSessionToken, readSessionToken, writeSessionToken } from "../lib/auth-storage"
import { queryClient, usersTrpcClient } from "../trpc"

export class SessionStore {
  token: string | null = readSessionToken()
  user: SessionUser | null = null
  isSessionPending = Boolean(this.token)
  #refreshVersion = 0

  constructor() {
    makeAutoObservable(this, {}, { autoBind: true })

    if (this.token) {
      void this.refreshSession()
    }
  }

  get isAuthenticated() {
    return Boolean(this.token && this.user)
  }

  get isAdmin() {
    return this.user?.role === "ADMIN"
  }

  async setSessionToken(nextToken: string) {
    writeSessionToken(nextToken)

    runInAction(() => {
      this.token = nextToken
      this.user = null
      this.isSessionPending = true
    })

    await queryClient.invalidateQueries()
    await this.refreshSession()
  }

  clearSession() {
    this.#refreshVersion += 1
    clearSessionToken()

    runInAction(() => {
      this.token = null
      this.user = null
      this.isSessionPending = false
    })

    void queryClient.invalidateQueries()
  }

  async refreshSession() {
    if (!this.token) {
      runInAction(() => {
        this.user = null
        this.isSessionPending = false
      })
      return
    }

    const refreshVersion = ++this.#refreshVersion

    runInAction(() => {
      this.isSessionPending = true
    })

    try {
      const user = (await usersTrpcClient.me.query()) as SessionUser

      if (refreshVersion !== this.#refreshVersion) {
        return
      }

      runInAction(() => {
        this.user = user
        this.isSessionPending = false
      })
    } catch {
      if (refreshVersion !== this.#refreshVersion) {
        return
      }

      clearSessionToken()

      runInAction(() => {
        this.token = null
        this.user = null
        this.isSessionPending = false
      })

      void queryClient.invalidateQueries()
    }
  }
}

export const sessionStore = new SessionStore()
