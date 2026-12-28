"use client";

import {
  FormEvent,
  useEffect,
  useRef,
  useState,
} from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

type BrowserSupabaseClient = ReturnType<
  typeof import("@/app/lib/supabase/client").createClient
>;

export default function ResetPasswordPage() {
  // Do not initialize the browser auth client during server prerendering.
  const supabaseRef = useRef<BrowserSupabaseClient | null>(null);

  const router =
    useRouter();

  const [
    checkingSession,
    setCheckingSession,
  ] =
    useState(true);

  const [
    authorized,
    setAuthorized,
  ] =
    useState(false);

  const [
    saving,
    setSaving,
  ] =
    useState(false);

  const [
    newPassword,
    setNewPassword,
  ] =
    useState("");

  const [
    confirmPassword,
    setConfirmPassword,
  ] =
    useState("");

  const [
    message,
    setMessage,
  ] =
    useState("");

  const [
    errorMessage,
    setErrorMessage,
  ] =
    useState("");

  /*
    When this page loads, the user
    should already have a valid
    Supabase recovery session because
    the Forgot Password page verified
    the 6-digit recovery code first.
  */
  useEffect(
    () => {
      let active = true;

      async function checkRecoverySession() {
        setCheckingSession(true);
        setErrorMessage("");
        setMessage("");

        try {
          // Import and initialize only after the component mounts in the browser.
          const { createClient } = await import("@/app/lib/supabase/client");
          if (!active) {
            return;
          }

          const supabase = supabaseRef.current ?? createClient();
          supabaseRef.current = supabase;

          const {
            data:
              {
                user,
              },
            error,
          } =
            await supabase.auth
              .getUser();

          if (!active) {
            return;
          }

          if (
            error ||
            !user
          ) {
            console.error(
              "Recovery session check error:",
              error
            );

            setAuthorized(false);

            setErrorMessage(
              "Your password recovery session is missing or has expired. Please request a new reset code."
            );

            setCheckingSession(false);

            return;
          }

          /*
            ADMIN-ONLY SAFETY CHECK

            Make sure the authenticated
            Supabase user is also listed
            in HBE's admin_users table.
          */
          const {
            data:
              adminUser,
            error:
              adminError,
          } =
            await supabase
              .from(
                "admin_users"
              )
              .select(
                "id, role"
              )
              .eq(
                "id",
                user.id
              )
              .maybeSingle();

          if (!active) {
            return;
          }

          if (
            adminError ||
            !adminUser
          ) {
            console.error(
              "HBE admin authorization error:",
              adminError
            );

            await supabase.auth
              .signOut();

            setAuthorized(false);

            setErrorMessage(
              "This account is not authorized for HBE administration."
            );

            setCheckingSession(false);

            return;
          }

          setAuthorized(true);

          setMessage(
            "Identity verified. You can now create your new HBE administrator password."
          );

        } catch (error) {
          console.error(
            "Recovery session verification failed:",
            error
          );

          if (!active) {
            return;
          }

          setAuthorized(false);

          setErrorMessage(
            "We could not verify your password recovery session. Please request a new reset code."
          );

        } finally {
          if (active) {
            setCheckingSession(false);
          }
        }
      }

      checkRecoverySession();

      return () => {
        active = false;
      };
    },
    []
  );

  /*
    Save the administrator's
    new password.
  */
  async function updatePassword(
    event:
      FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setErrorMessage("");
    setMessage("");

    const supabase = supabaseRef.current;

    if (!authorized || !supabase) {
      setErrorMessage(
        "Your password recovery session is not authorized."
      );

      return;
    }

    if (
      newPassword.length <
        8
    ) {
      setErrorMessage(
        "Your new password must be at least 8 characters."
      );

      return;
    }

    if (
      newPassword !==
        confirmPassword
    ) {
      setErrorMessage(
        "The two passwords do not match."
      );

      return;
    }

    setSaving(true);

    try {
      const {
        error,
      } =
        await supabase.auth
          .updateUser({
            password:
              newPassword,
          });

      if (error) {
        console.error(
          "Password update error:",
          error
        );

        setErrorMessage(
          error.message ||
            "We could not update your password."
        );

        return;
      }

      /*
        Clear the recovery session
        so the administrator signs in
        normally afterward.
      */
      await supabase.auth
        .signOut();

      sessionStorage.removeItem(
        "hbe_reset_email"
      );

      setMessage(
        "Password changed successfully. Returning to HBE Admin Login..."
      );

      setNewPassword("");
      setConfirmPassword("");

      setTimeout(
        () => {
          router.replace(
            "/admin/login"
          );
        },
        1400
      );

    } catch (error) {
      console.error(
        "Password update request failed:",
        error
      );

      setErrorMessage(
        "We could not update your password. Please try again."
      );

    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f7f4ef] px-4 py-12 text-[#171717]">

      <section className="w-full max-w-[590px] overflow-hidden border border-[#e1ddd6] bg-white shadow-[0_22px_60px_rgba(0,0,0,0.12)]">

        {/* HBE HEADER */}
        <div className="relative overflow-hidden border-b-4 border-[#c6a24a] bg-[#941f25] px-8 py-9 sm:px-10">

          <div className="absolute -right-12 -top-12 h-36 w-36 rounded-full border-[18px] border-white/5" />

          <div className="absolute -bottom-16 right-16 h-32 w-32 rounded-full border-[14px] border-[#c6a24a]/10" />

          <div className="relative">

            <p className="text-xs font-black uppercase tracking-[0.32em] text-[#c6a24a]">
              Heritage Boxing Entertainment
            </p>

            <h1 className="mt-2 text-3xl font-black uppercase text-white">
              Password Recovery
            </h1>

          </div>

        </div>

        <div className="px-8 py-10 sm:px-10">

          {/* CHECKING RECOVERY SESSION */}
          {checkingSession && (

            <div className="py-8 text-center">

              <div className="relative mx-auto flex h-28 w-28 items-center justify-center">

                <div className="absolute inset-0 animate-spin rounded-full border-4 border-[#e7e0d6] border-r-[#c6a24a] border-t-[#941f25]" />

                <div className="hbe-glove text-5xl">
                  🥊
                </div>

              </div>

              <p className="mt-6 text-xs font-black uppercase tracking-[0.22em] text-[#941f25]">
                HBE Security
              </p>

              <h2 className="mt-3 text-3xl font-black uppercase">
                Verifying Recovery Session
              </h2>

              <p className="mx-auto mt-4 max-w-md leading-7 text-[#625d56]">
                Please wait while HBE confirms your secure password recovery session.
              </p>

              <div className="mt-5 flex justify-center gap-2">

                <span className="hbe-dot h-2 w-2 rounded-full bg-[#941f25]" />

                <span className="hbe-dot h-2 w-2 rounded-full bg-[#c6a24a]" />

                <span className="hbe-dot h-2 w-2 rounded-full bg-[#941f25]" />

              </div>

            </div>

          )}

          {/* AUTHORIZED RESET FORM */}
          {!checkingSession &&
            authorized && (
              <>

                {/* SUCCESS / IDENTITY VERIFIED */}
                <div className="flex justify-center">

                  <div className="relative flex h-24 w-24 items-center justify-center">

                    <div className="absolute inset-0 animate-ping rounded-full border-2 border-[#c6a24a]/30" />

                    <div className="absolute inset-2 rounded-full border-4 border-[#c6a24a]" />

                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#941f25] text-3xl font-black text-white shadow-lg">
                      ✓
                    </div>

                  </div>

                </div>

                <p className="mt-6 text-center text-xs font-black uppercase tracking-[0.22em] text-[#941f25]">
                  Identity Verified
                </p>

                <h2 className="mt-3 text-center text-3xl font-black uppercase">
                  Create New Password
                </h2>

                <div className="mx-auto mt-4 h-1 w-16 bg-[#c6a24a]" />

                <p className="mx-auto mt-5 max-w-md text-center leading-7 text-[#625d56]">
                  Your verification code was accepted. Choose a new password for your HBE administrator account.
                </p>

                <form
                  onSubmit={
                    updatePassword
                  }
                  className="mt-8"
                >

                  <label
                    htmlFor="new_password"
                    className="block text-xs font-black uppercase tracking-[0.12em] text-[#625d56]"
                  >
                    New Password
                  </label>

                  <input
                    id="new_password"
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={
                      newPassword
                    }
                    onChange={(
                      event
                    ) =>
                      setNewPassword(
                        event.target.value
                      )
                    }
                    placeholder="Enter your new password"
                    className="mt-2 w-full border border-[#d8d2ca] bg-white px-4 py-4 text-lg outline-none transition focus:border-[#941f25] focus:ring-2 focus:ring-[#941f25]/10"
                  />

                  <p className="mt-2 text-xs leading-5 text-[#817a73]">
                    Use at least 8 characters.
                  </p>

                  <label
                    htmlFor="confirm_password"
                    className="mt-6 block text-xs font-black uppercase tracking-[0.12em] text-[#625d56]"
                  >
                    Confirm New Password
                  </label>

                  <input
                    id="confirm_password"
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={8}
                    value={
                      confirmPassword
                    }
                    onChange={(
                      event
                    ) =>
                      setConfirmPassword(
                        event.target.value
                      )
                    }
                    placeholder="Confirm your new password"
                    className="mt-2 w-full border border-[#d8d2ca] bg-white px-4 py-4 text-lg outline-none transition focus:border-[#941f25] focus:ring-2 focus:ring-[#941f25]/10"
                  />

                  <button
                    type="submit"
                    disabled={saving}
                    className="mt-8 flex min-h-[58px] w-full items-center justify-center bg-[#941f25] px-6 py-4 text-sm font-black uppercase tracking-[0.12em] text-white transition hover:bg-[#74181d] disabled:cursor-not-allowed disabled:opacity-60"
                  >

                    {saving ? (
                      <span className="flex items-center gap-3">

                        <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />

                        Saving Password...

                      </span>
                    ) : (
                      "Save New Password"
                    )}

                  </button>

                </form>

              </>
            )}

          {/* INVALID / EXPIRED SESSION */}
          {!checkingSession &&
            !authorized && (
              <>

                <p className="text-xs font-black uppercase tracking-[0.22em] text-[#941f25]">
                  Recovery Required
                </p>

                <h2 className="mt-3 text-3xl font-black uppercase">
                  Request A New Code
                </h2>

                <div className="mt-4 h-1 w-16 bg-[#c6a24a]" />

                <p className="mt-5 leading-7 text-[#625d56]">
                  Your secure password recovery session could not be verified. Return to the Forgot Password page and request a new 6-digit verification code.
                </p>

                <Link
                  href="/admin/forgot-password"
                  className="mt-8 flex min-h-[58px] w-full items-center justify-center bg-[#941f25] px-6 py-4 text-center text-sm font-black uppercase tracking-[0.12em] text-white transition hover:bg-[#74181d]"
                >
                  Request New Reset Code
                </Link>

              </>
            )}

          {/* SUCCESS MESSAGE */}
          {message && (

            <div className="mt-6 border border-green-200 bg-green-50 p-5 text-sm font-semibold leading-6 text-green-800">
              {message}
            </div>

          )}

          {/* ERROR MESSAGE */}
          {errorMessage && (

            <div className="mt-6 border border-red-200 bg-red-50 p-5 text-sm font-semibold leading-6 text-red-800">
              {errorMessage}
            </div>

          )}

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#e5e0d8] pt-6">

            <Link
              href="/admin/forgot-password"
              className="text-sm font-black uppercase tracking-wide text-[#941f25] hover:text-[#74181d]"
            >
              Forgot Password
            </Link>

            <Link
              href="/admin/login"
              className="text-sm font-black uppercase tracking-wide text-[#625d56] hover:text-[#171717]"
            >
              Back To Login
            </Link>

          </div>

        </div>

      </section>

      {/* HBE ANIMATIONS */}
      <style jsx>
        {`

          .hbe-glove {
            animation:
              hbePunch
              0.55s
              ease-in-out
              infinite
              alternate;
          }

          @keyframes hbePunch {

            0% {
              transform:
                translateX(-6px)
                rotate(-14deg)
                scale(0.9);
            }

            100% {
              transform:
                translateX(8px)
                rotate(8deg)
                scale(1.12);
            }

          }

          .hbe-dot {
            animation:
              hbeBounce
              0.9s
              ease-in-out
              infinite;
          }

          .hbe-dot:nth-child(2) {
            animation-delay:
              0.15s;
          }

          .hbe-dot:nth-child(3) {
            animation-delay:
              0.3s;
          }

          @keyframes hbeBounce {

            0%,
            100% {
              transform:
                translateY(0);
              opacity:
                0.45;
            }

            50% {
              transform:
                translateY(-7px);
              opacity:
                1;
            }

          }

        `}
      </style>

    </main>
  );
}
