const { data: { user }, error: userError } =
  await supabase.auth.getUser();

if (userError || !user) {
  throw new Error("User not authenticated");
}

const { data, error } = await supabase
  .from("journal_analysis")
  .insert({
    user_id: user.id,
    journal,
    productivity_score: aiResult.productivityScore,
    summary: aiResult.summary,
    feedback: aiResult.feedback,
    categories: aiResult.categories,
    sleep_hours: aiResult.sleepHours,
    study_hours: aiResult.studyHours,
    activity: aiResult.activity
  })
  .select();

console.log("INSERT DATA:", data);
console.log("INSERT ERROR:", error);
