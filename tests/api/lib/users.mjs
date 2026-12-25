// The people in the test. Every test file uses the same ones.
import { Client } from './client.mjs'

export const ADMIN_EMAIL = process.env.ADMIN_EMAIL ?? 'admin@learnx.local'
export const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? 'Admin12345'
export const DEMO_PASSWORD = process.env.DEMO_PASSWORD ?? 'Demo12345'

/** Random letters, so that every run makes new accounts. */
export const run = Math.random().toString(36).slice(2, 8)

/** Things that one step creates and a later step needs, such as the course id. */
export const ctx = {}

export const admin = new Client('admin')
/** The demo lecturer, who owns SCI-101 and MAT-101. */
export const lecturer = new Client('lecturer')
/** A second lecturer, who must NOT see the data of lecturer 1. */
export const lecturer2 = new Client('lecturer2')
/** A new student who signs up in this run. */
export const student = new Client('student')
/** Another student, who must NOT see the data of student 1. */
export const student2 = new Client('student2')
/** Someone who is not signed in. */
export const anon = new Client('anonymous')
