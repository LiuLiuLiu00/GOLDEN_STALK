import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { z } from 'zod';
import { AlertCircle, ArrowLeft, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useAdminLogin } from '@/hooks/use-admin';
import { getAdminToken, setAdminToken } from '@/lib/admin-auth';
import { getApiErrorMessage } from '@/lib/api-error';
import type { AdminLoginRequest } from '@shared/api.interface';
import { tr } from '@/lib/admin-i18n';
import AdminLangToggle from '@/components/admin/AdminLangToggle';

const loginSchema = z.object({
  email: z.string().trim().min(1, tr('请输入账号')),
  password: z.string().min(1, tr('请输入密码')),
});

type LoginFormValues = z.infer<typeof loginSchema>;

const AdminLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const login = useAdminLogin();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [hasSession] = useState<boolean>(() => Boolean(getAdminToken()));

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit: SubmitHandler<LoginFormValues> = async (data) => {
    if (login.isPending) return;
    setErrorMessage(null);
    const request: AdminLoginRequest = {
      email: data.email.trim(),
      password: data.password,
    };
    try {
      const response = await login.mutateAsync(request);
      setAdminToken(response.token);
      toast.success(tr('登录成功'));
      navigate('/admin', { replace: true });
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error, tr('登录失败，请检查邮箱与密码')));
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-gallery text-gallery-foreground">
      <div className="gallery-vignette pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="absolute right-5 top-5 z-10">
        <AdminLangToggle className="border-gallery-foreground/20 bg-gallery-foreground/10" />
      </div>
      <div className="relative mx-auto grid min-h-screen w-full max-w-[1120px] items-center gap-10 px-5 py-10 sm:px-8 lg:grid-cols-[minmax(0,1fr)_420px] lg:gap-16">
        <div className="hidden lg:block">
          <div className="flex items-center gap-3">
            <span className="h-px w-8 bg-wheat" aria-hidden="true" />
            <p className="tnum text-[11px] uppercase tracking-[0.28em] text-wheat">
              Atelier Console
            </p>
          </div>
          <h1 className="font-display mt-5 text-5xl font-medium leading-[1.05] tracking-tight">
            GOLDEN STALK
          </h1>
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-gallery-foreground/65">
            {tr('Golden Stalk 麦秆画艺廊运营管理台，处理订单、发货与作品库存。')}
          </p>
          <div className="straw-rule mt-8 max-w-xs rounded-full" />
        </div>

        <div className="w-full">
          <div className="mb-6 lg:hidden">
            <p className="tnum text-[11px] uppercase tracking-[0.26em] text-wheat">
              Atelier Console
            </p>
            <p className="font-display mt-1 text-2xl font-medium tracking-wide">GOLDEN STALK</p>
            <div className="straw-rule mt-4 max-w-[160px] rounded-full" />
          </div>

          <div className="rounded-xl border border-card-border bg-card p-6 text-card-foreground shadow-xl sm:p-8">
            <div className="mb-6">
              <h2 className="font-display text-2xl font-medium leading-tight text-foreground">
                {tr('管理员登录')}
              </h2>
              <p className="mt-1.5 text-[13px] text-muted-foreground">
                {tr('使用管理员账号与密码进入运营台。')}
              </p>
            </div>

            {errorMessage ? (
              <Alert variant="destructive" className="mb-4">
                <AlertCircle className="size-4" />
                <AlertTitle>{tr('登录失败')}</AlertTitle>
                <AlertDescription>{errorMessage}</AlertDescription>
              </Alert>
            ) : null}

            <Form {...form}>
              <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        {tr('账号')} <span aria-hidden="true" className="text-destructive">*</span>
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="text"
                          autoComplete="username"
                          placeholder={tr("请输入管理员账号")}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        {tr('密码')} <span aria-hidden="true" className="text-destructive">*</span>
                      </FormLabel>
                      <FormControl>
                        <Input
                          type="password"
                          autoComplete="current-password"
                          placeholder={tr("请输入密码")}
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" className="w-full" disabled={login.isPending}>
                  {login.isPending ? <Loader2 className="size-4 animate-spin" /> : null}
                  {login.isPending ? tr('登录中…') : tr('登录')}
                </Button>
              </form>
            </Form>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-[13px]">
              <Link
                to="/"
                className="inline-flex items-center gap-1.5 text-muted-foreground transition-colors hover:text-primary"
              >
                <ArrowLeft className="size-3.5" />
                {tr('返回店铺')}
              </Link>
              {hasSession ? (
                <Link to="/admin" className="text-primary underline-offset-4 hover:underline">
                  {tr('当前已登录，进入管理后台')}
                </Link>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminLoginPage;
