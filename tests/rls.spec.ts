
import { test, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL!;
const key = process.env.SUPABASE_ANON_KEY!;

const userA = createClient(url, key);
const userB = createClient(url, key);

let userAId: string;
let userBId: string;
let journalId: string;

test.describe.serial("Mindspace RLS tests", () => {

  test.beforeAll(async () => {
    const a = await userA.auth.signInWithPassword({
      email: process.env.USER_A_EMAIL!,
      password: process.env.USER_A_PASSWORD!,
    });

    const b = await userB.auth.signInWithPassword({
      email: process.env.USER_B_EMAIL!,
      password: process.env.USER_B_PASSWORD!,
    });

    expect(a.error).toBeNull();
    expect(b.error).toBeNull();

    userAId = a.data.user!.id;
    userBId = b.data.user!.id;
  });

  test("User A can insert a journal", async () => {
    const { data, error } = await userA
      .from("journal_analysis")
      .insert({
        user_id: userAId,
        journal: `Playwright test ${Date.now()}`,
        productivity_score: 70,
        summary: "RLS test",
        feedback: "Test feedback",
        categories: ["testing"],
        sleep_hours: 7,
        study_hours: 2,
        activity: "testing",
      })
      .select()
      .single();

    expect(error).toBeNull();
    expect(data.user_id).toBe(userAId);

    journalId = data.id;
  });

  test("User A can read their journal", async () => {
    const { data, error } = await userA
      .from("journal_analysis")
      .select("*")
      .eq("id", journalId);

    expect(error).toBeNull();
    expect(data).toHaveLength(1);
  });

  test("User B cannot read User A's journal", async () => {
    const { data, error } = await userB
      .from("journal_analysis")
      .select("*")
      .eq("id", journalId);

    expect(error).toBeNull();
    expect(data).toHaveLength(0);
  });

  test("User B cannot update User A's journal", async () => {
    const { data, error } = await userB
      .from("journal_analysis")
      .update({ journal: "Unauthorized update" })
      .eq("id", journalId)
      .select();

    expect(error).toBeNull();
    expect(data).toHaveLength(0);
  });

  test("User B cannot delete User A's journal", async () => {
    const { data, error } = await userB
      .from("journal_analysis")
      .delete()
      .eq("id", journalId)
      .select();

    expect(error).toBeNull();
    expect(data).toHaveLength(0);
  });

  test("User A cannot insert a journal for User B", async () => {
    const { data, error } = await userA
      .from("journal_analysis")
      .insert({
        user_id: userBId,
        journal: "Unauthorized journal",
        productivity_score: 50,
        summary: "RLS test",
        feedback: "Test",
        categories: ["testing"],
        sleep_hours: 7,
        study_hours: 1,
        activity: "testing",
      })
      .select();

    expect(error).not.toBeNull();
    expect(data).toBeNull();
  });

  test.afterAll(async () => {
    if (journalId) {
      await userA
        .from("journal_analysis")
        .delete()
        .eq("id", journalId);
    }

    await userA.auth.signOut();
    await userB.auth.signOut();
  });
});
