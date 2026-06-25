"use client";

import { useState } from "react";
import { useRouter, Link } from "@/i18n/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { toast } from "sonner";
import { useTranslations } from "next-intl";

import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { LoginSchema } from "@/lib/validation/auth.schemas";

type LoginType = z.infer<typeof LoginSchema>;

export default function LoginClient() {
  const router = useRouter();
  const t = useTranslations("Auth.login");
  const [step, setStep] = useState<"email" | "otp">("email");
  const [loading, setLoading] = useState(false);
  const [emailAddress, setEmailAddress] = useState("");
  // Local state for the OTP code
  const [otpValue, setOtpValue] = useState("");

  const emailForm = useForm<LoginType>({
    resolver: zodResolver(LoginSchema),
    defaultValues: { email: "" },
  });

  // Handle email submission to dispatch OTP
  async function onSendOtp(data: LoginType) {
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: data.email }),
      });

      const body = await res.json();
      if (!res.ok) {
        throw new Error(body.error || "Failed to send code.");
      }

      setEmailAddress(data.email);
      setStep("otp");
      toast.success("Verification code sent to your email.");
    } catch (err: any) {
      toast.error(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  // Handle OTP token verification
  async function onVerifyOtp() {
    if (otpValue.length < 6 || otpValue.length > 8) return;
    setLoading(true);
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: emailAddress,
          token: otpValue,
          type: "signup", // Login uses "signup" mapping in controller
        }),
      });

      const body = await res.json();
      if (!res.ok) {
        throw new Error(body.error || "Verification failed.");
      }

      toast.success("Signed in successfully!");
      router.push("/dashboard");
      router.refresh();
    } catch (err: any) {
      toast.error(err.message || "Invalid or expired code.");
    } finally {
      setLoading(false);
    }
  }

  // Resend code handler
  async function onResendCode() {
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: emailAddress }),
      });
      if (!res.ok) throw new Error();
      toast.success("A new verification code has been sent.");
    } catch {
      toast.error("Failed to resend verification code.");
    }
  }

  // Simple state-based validation
  const isLengthInvalid = otpValue.length > 0 && (otpValue.length < 6 || otpValue.length > 8);
  const isValidLength = otpValue.length >= 6 && otpValue.length <= 8;

  return (
    <Card className="border-border/60 shadow-elegant">
      <CardContent className="p-8">
        {step === "email" ? (
          <>
            <h1 className="text-2xl font-semibold">{t("title")}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{t("description")}</p>
 
            <Form {...emailForm}>
              <form onSubmit={emailForm.handleSubmit(onSendOtp)} className="mt-6 space-y-4">
                <FormField
                  control={emailForm.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem className="space-y-1.5">
                      <FormLabel>{t("emailLabel")}</FormLabel>
                      <FormControl>
                        <Input
                          placeholder={t("emailPlaceholder")}
                          type="email"
                          autoComplete="email"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
 
                <Button type="submit" disabled={loading} className="w-full bg-gradient-primary text-primary-foreground">
                  {loading ? t("sendingCode") : t("sendCode")}
                </Button>
 
                <div className="relative my-4 flex items-center justify-center">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-border/60" />
                  </div>
                  <span className="relative bg-card px-2 text-[10px] uppercase text-muted-foreground">
                    {t("orContinueWith")}
                  </span>
                </div>
 
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={() => {
                      window.location.href = "/api/auth/oauth?provider=google";
                    }}
                  >
                    Google
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full"
                    onClick={() => {
                      window.location.href = "/api/auth/oauth?provider=linkedin_oidc";
                    }}
                  >
                    LinkedIn
                  </Button>
                </div>
              </form>
            </Form>
            <p className="mt-6 text-center text-sm text-muted-foreground">
              {t("newToReachvo")}{" "}
              <Link href="/signup" className="text-primary hover:underline font-medium">
                {t("createAccount")}
              </Link>
            </p>
          </>
        ) : (
          <>
            <h1 className="text-2xl font-semibold">{t("enterCode")}</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {t.rich("codeSent", {
                email: () => <span className="font-semibold text-foreground">{emailAddress}</span>,
              })}
            </p>
 
            <div className="mt-6 space-y-4">
              <div className="space-y-1.5 flex flex-col items-center">
                <Label className="self-start">{t("verificationCode")}</Label>
                
                <div className="flex justify-center w-full py-2">
                  <InputOTP
                    maxLength={8}
                    value={otpValue}
                    onChange={setOtpValue}
                  >
                    <InputOTPGroup>
                      <InputOTPSlot index={0} />
                      <InputOTPSlot index={1} />
                      <InputOTPSlot index={2} />
                      <InputOTPSlot index={3} />
                      <InputOTPSlot index={4} />
                      <InputOTPSlot index={5} />
                      <InputOTPSlot index={6} />
                      <InputOTPSlot index={7} />
                    </InputOTPGroup>
                  </InputOTP>
                </div>
 
                {isLengthInvalid && (
                  <p className="text-[0.8rem] font-medium text-destructive self-start">
                    {t("codeLengthError")}
                  </p>
                )}
              </div>
 
              {/* Show button ONLY when validation passes */}
              {isValidLength && (
                <Button 
                  type="button" 
                  disabled={loading} 
                  onClick={onVerifyOtp}
                  className="w-full bg-gradient-primary text-primary-foreground"
                >
                  {loading ? t("verifying") : t("verifyAndSignIn")}
                </Button>
              )}
 
              <div className="mt-4 flex items-center justify-between text-xs">
                <button
                  type="button"
                  onClick={onResendCode}
                  className="text-primary hover:underline cursor-pointer"
                >
                  {t("resendCode")}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOtpValue("");
                    setStep("email");
                  }}
                  className="text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  {t("changeEmail")}
                </button>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
