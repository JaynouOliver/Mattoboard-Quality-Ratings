import { useEffect, useMemo, useState } from "react";
import {
  AppBar, Toolbar, Typography, Box, Stack, Paper, TextField, Button,
  Chip, Alert, Link, Accordion, AccordionSummary, AccordionDetails,
  Container, Tooltip,
} from "@mui/material";
import ThumbUpIcon from "@mui/icons-material/ThumbUp";
import ThumbDownIcon from "@mui/icons-material/ThumbDown";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import datasetJson from "./dataset.json";
import { WEBHOOK_URL, DATASET_VERSION } from "./config";
import type { DatasetEntry, Verdict, Vote } from "./types";

const dataset = datasetJson as DatasetEntry[];

// localStorage keys
const KEY_EMAIL = "rating-site-email";
const KEY_NAME = "rating-site-name";
const KEY_VOTES = "rating-site-votes";

type LocalVotes = Record<string, { verdict: Verdict; notes: string }>;

export default function App() {
  // ─── Identity ──────────────────────────────────────────────────────────
  const [email, setEmail] = useState(() => localStorage.getItem(KEY_EMAIL) || "");
  const [name, setName] = useState(() => localStorage.getItem(KEY_NAME) || "");
  const [identitySaved, setIdentitySaved] = useState(
    () => !!localStorage.getItem(KEY_EMAIL),
  );

  // ─── Votes (cached per browser, also synced to webhook on submit) ──────
  const [votes, setVotes] = useState<LocalVotes>(() => {
    try {
      return JSON.parse(localStorage.getItem(KEY_VOTES) || "{}");
    } catch {
      return {};
    }
  });
  useEffect(() => {
    localStorage.setItem(KEY_VOTES, JSON.stringify(votes));
  }, [votes]);

  // ─── Submit state ──────────────────────────────────────────────────────
  const [submitting, setSubmitting] = useState(false);
  const [submittedAt, setSubmittedAt] = useState<number | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // ─── Counts ────────────────────────────────────────────────────────────
  const counts = useMemo(() => {
    let good = 0,
      bad = 0,
      unsure = 0,
      missing = 0;
    for (const e of dataset) {
      const v = votes[e.id]?.verdict;
      if (v === "good") good++;
      else if (v === "bad") bad++;
      else if (v === "unsure") unsure++;
      else missing++;
    }
    return { good, bad, unsure, missing, total: dataset.length };
  }, [votes]);

  const setVerdict = (id: string, verdict: Verdict) => {
    setVotes((v) => {
      const cur = v[id]?.verdict;
      if (cur === verdict) {
        const { [id]: _, ...rest } = v;
        return rest;
      }
      return { ...v, [id]: { verdict, notes: v[id]?.notes ?? "" } };
    });
  };
  const setNotes = (id: string, notes: string) =>
    setVotes((v) => ({
      ...v,
      [id]: { verdict: v[id]?.verdict ?? "unsure", notes },
    }));

  // ─── Submit all votes to the webhook ───────────────────────────────────
  const submit = async () => {
    if (counts.missing === dataset.length) {
      alert("Tag at least one image before submitting.");
      return;
    }
    if (
      !WEBHOOK_URL ||
      WEBHOOK_URL === "PASTE_GOOGLE_APPS_SCRIPT_URL_HERE"
    ) {
      alert(
        "Webhook URL not configured. Edit src/config.ts and set WEBHOOK_URL.",
      );
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      const payload: Vote[] = dataset
        .filter((e) => votes[e.id])
        .map((e) => ({
          email,
          name,
          imageId: e.id,
          imageLabel: e.label,
          model: e.model,
          scenario: e.scenario,
          verdict: votes[e.id].verdict,
          notes: votes[e.id].notes,
          ts: Date.now(),
          datasetVersion: DATASET_VERSION,
        }) as any);

      // Apps Script web apps require text/plain to avoid the CORS preflight
      // (which Apps Script doesn't accept). The receiving script reads
      // e.postData.contents and JSON.parses it.
      await fetch(WEBHOOK_URL, {
        method: "POST",
        mode: "no-cors", // Apps Script returns CORS-incompatible response;
                         // we don't need to read it.
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({ votes: payload }),
      });
      setSubmittedAt(Date.now());
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : String(e));
    } finally {
      setSubmitting(false);
    }
  };

  // ─── Identity gate ─────────────────────────────────────────────────────
  if (!identitySaved) {
    return (
      <Container maxWidth="sm" sx={{ py: 6 }}>
        <Paper sx={{ p: 4 }}>
          <Typography variant="h5" gutterBottom>
            Image quality rating
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Help diagnose the image-gen regression. You'll see {dataset.length}{" "}
            renders — vote good / bad / unsure on each. Takes ~5–10 minutes.
            Anyone with the link can see all results.
          </Typography>
          <Stack spacing={2}>
            <TextField
              label="Your email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              fullWidth
            />
            <TextField
              label="Your name (optional)"
              value={name}
              onChange={(e) => setName(e.target.value)}
              fullWidth
            />
            <Button
              variant="contained"
              size="large"
              onClick={() => {
                if (!email.trim() || !email.includes("@")) {
                  alert("Please enter a valid email.");
                  return;
                }
                localStorage.setItem(KEY_EMAIL, email.trim());
                localStorage.setItem(KEY_NAME, name.trim());
                setIdentitySaved(true);
              }}
            >
              Start rating
            </Button>
          </Stack>
        </Paper>
      </Container>
    );
  }

  // ─── Rating UI ─────────────────────────────────────────────────────────
  return (
    <Box sx={{ minHeight: "100vh" }}>
      <AppBar
        position="sticky"
        color="default"
        elevation={0}
        sx={{ borderBottom: 1, borderColor: "divider" }}
      >
        <Toolbar>
          <Box sx={{ flex: 1 }}>
            <Typography variant="h6">Image quality rating</Typography>
            <Typography variant="caption" color="text.secondary">
              {email}
              {name ? ` · ${name}` : ""} · dataset: {DATASET_VERSION}
            </Typography>
          </Box>
          <Stack direction="row" spacing={1} alignItems="center">
            <Chip
              icon={<ThumbUpIcon fontSize="small" />}
              label={counts.good}
              color="success"
              variant="outlined"
              size="small"
            />
            <Chip
              icon={<ThumbDownIcon fontSize="small" />}
              label={counts.bad}
              color="error"
              variant="outlined"
              size="small"
            />
            <Chip
              icon={<HelpOutlineIcon fontSize="small" />}
              label={counts.unsure}
              color="warning"
              variant="outlined"
              size="small"
            />
            <Chip label={`${counts.missing} unrated`} size="small" />
            <Button
              variant="contained"
              onClick={submit}
              disabled={submitting}
              sx={{ ml: 2 }}
            >
              {submitting ? "Submitting…" : `Submit all (${counts.total - counts.missing})`}
            </Button>
          </Stack>
        </Toolbar>
      </AppBar>

      <Container maxWidth="xl" sx={{ py: 3 }}>
        {submittedAt && (
          <Alert severity="success" sx={{ mb: 2 }}>
            Votes submitted at {new Date(submittedAt).toLocaleTimeString()}. Thanks! You
            can update votes and resubmit any time.
          </Alert>
        )}
        {submitError && (
          <Alert severity="error" sx={{ mb: 2 }}>
            Submit failed: {submitError}
          </Alert>
        )}

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(380px, 1fr))",
            gap: 2,
          }}
        >
          {dataset.map((entry) => (
            <RatingCard
              key={entry.id}
              entry={entry}
              verdict={votes[entry.id]?.verdict}
              notes={votes[entry.id]?.notes ?? ""}
              onVerdict={(v) => setVerdict(entry.id, v)}
              onNotes={(n) => setNotes(entry.id, n)}
            />
          ))}
        </Box>
      </Container>
    </Box>
  );
}

// ─── One image card ───────────────────────────────────────────────────────
function RatingCard({
  entry,
  verdict,
  notes,
  onVerdict,
  onNotes,
}: {
  entry: DatasetEntry;
  verdict?: Verdict;
  notes: string;
  onVerdict: (v: Verdict) => void;
  onNotes: (s: string) => void;
}) {
  const verdictColor =
    verdict === "good"
      ? "success.main"
      : verdict === "bad"
        ? "error.main"
        : verdict === "unsure"
          ? "warning.main"
          : "transparent";

  return (
    <Paper
      variant="outlined"
      sx={{ overflow: "hidden", borderLeft: 4, borderLeftColor: verdictColor }}
    >
      <Box sx={{ p: 1.5, bgcolor: "action.hover", borderBottom: 1, borderColor: "divider" }}>
        <Typography variant="subtitle2" noWrap>
          {entry.label}
        </Typography>
        <Stack direction="row" spacing={0.5} sx={{ mt: 0.5 }} flexWrap="wrap">
          <Chip
            label={`model: ${entry.model}`}
            size="small"
            color={entry.model === "gemini-pro" ? "info" : "default"}
          />
          <Chip label={entry.scenario} size="small" variant="outlined" />
        </Stack>
      </Box>

      <Box
        component="a"
        href={entry.imageUrl}
        target="_blank"
        rel="noopener"
        sx={{ display: "block" }}
      >
        <Box
          component="img"
          src={entry.imageUrl}
          alt={entry.label}
          sx={{ width: "100%", display: "block" }}
        />
      </Box>

      <Stack direction="row" sx={{ borderTop: 1, borderColor: "divider" }}>
        <VerdictButton
          label="Good"
          icon={<ThumbUpIcon fontSize="small" />}
          color="success"
          active={verdict === "good"}
          onClick={() => onVerdict("good")}
        />
        <VerdictButton
          label="Bad"
          icon={<ThumbDownIcon fontSize="small" />}
          color="error"
          active={verdict === "bad"}
          onClick={() => onVerdict("bad")}
        />
        <VerdictButton
          label="Unsure"
          icon={<HelpOutlineIcon fontSize="small" />}
          color="warning"
          active={verdict === "unsure"}
          onClick={() => onVerdict("unsure")}
        />
      </Stack>

      <Box sx={{ p: 1.5 }}>
        <TextField
          fullWidth
          size="small"
          placeholder="Notes (optional)"
          value={notes}
          onChange={(e) => onNotes(e.target.value)}
        />
      </Box>

      <Accordion disableGutters elevation={0} sx={{ "&::before": { display: "none" } }}>
        <AccordionSummary expandIcon={<ExpandMoreIcon />}>
          <Typography variant="caption">Brief & prompt sent to the model</Typography>
        </AccordionSummary>
        <AccordionDetails>
          <Typography variant="overline" color="text.secondary">
            Brief
          </Typography>
          <Box
            component="pre"
            sx={{
              whiteSpace: "pre-wrap",
              bgcolor: "action.hover",
              p: 1,
              fontSize: 12,
              borderRadius: 1,
              mt: 0.5,
              mb: 1,
            }}
          >
            {entry.brief}
          </Box>
          <Typography variant="overline" color="text.secondary">
            Room generation prompt
          </Typography>
          <Box
            component="pre"
            sx={{
              whiteSpace: "pre-wrap",
              bgcolor: "action.hover",
              p: 1,
              fontSize: 12,
              borderRadius: 1,
              mt: 0.5,
            }}
          >
            {entry.roomGenerationPrompt}
          </Box>
          <Tooltip title="Open the full-size image in a new tab">
            <Link
              href={entry.imageUrl}
              target="_blank"
              rel="noopener"
              sx={{ display: "inline-flex", alignItems: "center", mt: 1, fontSize: 12 }}
            >
              open image <OpenInNewIcon fontSize="inherit" sx={{ ml: 0.5 }} />
            </Link>
          </Tooltip>
        </AccordionDetails>
      </Accordion>
    </Paper>
  );
}

function VerdictButton({
  label,
  icon,
  color,
  active,
  onClick,
}: {
  label: string;
  icon: React.ReactNode;
  color: "success" | "error" | "warning";
  active: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      onClick={onClick}
      startIcon={icon}
      color={color}
      variant={active ? "contained" : "text"}
      sx={{ flex: 1, borderRadius: 0, py: 0.75 }}
    >
      {label}
    </Button>
  );
}
