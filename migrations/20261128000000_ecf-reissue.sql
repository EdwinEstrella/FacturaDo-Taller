-- Migration: reissue a DGII-rejected e-CF with a new e-NCF.
-- DGII never accepts a rejected e-NCF again (1209 "Este número de secuencia ya ha sido utilizado"),
-- so a rejected document is recovered by giving the same EcfDocument the next e-NCF of its type.
-- The previous e-NCF stays in EcfDocumentEvent. Applied to production with user authorization (2026-11-28).

-- ---------------------------------------------------------------------------
-- 1. reissue_rejected_ecf_document: next e-NCF + resubmit job for a rejected document
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.reissue_rejected_ecf_document(p_ecf_document_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  v_document public."EcfDocument"%ROWTYPE;
  v_reservation json;
  v_encf text;
  v_expires_on date;
  v_job_id uuid;
BEGIN
  SELECT *
  INTO v_document
  FROM public."EcfDocument"
  WHERE id = p_ecf_document_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'ECF_DOCUMENT_NOT_FOUND: %', p_ecf_document_id
      USING ERRCODE = 'P0002';
  END IF;

  IF v_document.status <> 'rejected' THEN
    RAISE EXCEPTION 'ECF_NOT_REJECTED: document % is %', p_ecf_document_id, v_document.status
      USING ERRCODE = 'P0001';
  END IF;

  v_reservation := public.reserve_encf(v_document."ecfType");
  v_encf := v_reservation->>'encf';
  v_expires_on := (v_reservation->>'expires_on')::date;

  UPDATE public."EcfDocument"
  SET encf = v_encf,
      "sequenceExpiresOn" = v_expires_on,
      status = 'queued',
      "dgiiTrackId" = NULL,
      "dgiiSecurityCode" = NULL,
      "dgiiStatusCode" = NULL,
      "dgiiStatusMessage" = 'Reenviado con nuevo e-NCF',
      "dgiiMessages" = NULL,
      "xmlHash" = NULL,
      "submittedAt" = NULL,
      "rejectedAt" = NULL,
      "lastError" = NULL,
      "updatedAt" = now()
  WHERE id = p_ecf_document_id;

  IF v_document."invoiceId" IS NOT NULL THEN
    UPDATE public."Invoice"
    SET ncf = v_encf
    WHERE id = v_document."invoiceId";
  END IF;

  INSERT INTO public."FiscalOutbox" ("ecfDocumentId", operation, status, "idempotencyKey")
  VALUES (p_ecf_document_id, 'resubmit', 'queued', format('reissue:%s:%s', p_ecf_document_id, v_encf))
  RETURNING id INTO v_job_id;

  INSERT INTO public."EcfDocumentEvent" ("ecfDocumentId", "fromStatus", "toStatus", reason, metadata, "createdBy")
  VALUES (
    p_ecf_document_id,
    'rejected',
    'queued',
    'reissued_with_new_encf',
    jsonb_build_object(
      'previousEncf', v_document.encf,
      'newEncf', v_encf,
      'previousError', v_document."lastError",
      'outbox_id', v_job_id
    ),
    'trusted_rpc'
  );

  RETURN json_build_object('ok', true, 'encf', v_encf, 'previous_encf', v_document.encf, 'outbox_id', v_job_id);
END;
$$;

-- Burns a fiscal sequence number: only the server (admin key) may call it.
REVOKE ALL ON FUNCTION public.reissue_rejected_ecf_document(uuid) FROM PUBLIC, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. reenqueue_ecf_document: a rejected e-NCF must never be sent again
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.reenqueue_ecf_document(p_ecf_document_id uuid)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
DECLARE
  v_document public."EcfDocument"%ROWTYPE;
  v_job public."FiscalOutbox"%ROWTYPE;
  v_key text;
BEGIN
  SELECT *
  INTO v_document
  FROM public."EcfDocument"
  WHERE id = p_ecf_document_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'ECF_DOCUMENT_NOT_FOUND: %', p_ecf_document_id
      USING ERRCODE = 'P0002';
  END IF;

  SELECT *
  INTO v_job
  FROM public."FiscalOutbox"
  WHERE "ecfDocumentId" = p_ecf_document_id
    AND operation = 'resubmit'
    AND (
      status IN ('queued', 'retryable_error')
      OR (status = 'processing' AND "lockedAt" >= now() - interval '15 minutes')
    )
  ORDER BY "createdAt" DESC
  LIMIT 1;

  IF FOUND THEN
    RETURN json_build_object(
      'ok', true,
      'idempotent', true,
      'outbox_id', v_job.id,
      'status', v_document.status
    );
  END IF;

  IF v_document.status = 'rejected' THEN
    RAISE EXCEPTION 'ECF_REJECTED_USE_REISSUE: document % was rejected by DGII; use reissue_rejected_ecf_document', p_ecf_document_id
      USING ERRCODE = 'P0001';
  END IF;

  IF v_document.status NOT IN ('retryable_error', 'terminal_error', 'pending_configuration') THEN
    RAISE EXCEPTION 'ECF_NOT_ELIGIBLE: document % cannot be re-enqueued from status %', p_ecf_document_id, v_document.status
      USING ERRCODE = 'P0001';
  END IF;

  v_key := format('manual_reenqueue:%s:%s', p_ecf_document_id, txid_current());

  INSERT INTO public."FiscalOutbox" ("ecfDocumentId", operation, status, "idempotencyKey")
  VALUES (p_ecf_document_id, 'resubmit', 'queued', v_key)
  RETURNING * INTO v_job;

  UPDATE public."EcfDocument"
  SET status = 'queued',
      "lastError" = NULL,
      "dgiiStatusMessage" = 'Reencolado manualmente',
      "updatedAt" = now()
  WHERE id = p_ecf_document_id;

  INSERT INTO public."EcfDocumentEvent" ("ecfDocumentId", "fromStatus", "toStatus", reason, metadata, "createdBy")
  VALUES (
    p_ecf_document_id,
    v_document.status,
    'queued',
    'manual_reenqueue',
    jsonb_build_object('outbox_id', v_job.id, 'idempotency_key', v_key),
    'trusted_rpc'
  );

  RETURN json_build_object(
    'ok', true,
    'idempotent', false,
    'outbox_id', v_job.id,
    'status', 'queued'
  );
END;
$$;
