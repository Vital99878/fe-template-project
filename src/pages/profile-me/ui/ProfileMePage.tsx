import { endpoints } from '@/shared/api'
import { apiQueryKey, useApiQuery } from '@/shared/api/reactQuery'
import { PageQueryGuard } from '@/shared/ui/blocks'
import { Button } from '@/shared/ui/button'
import { Card, CardContent, CardHeader } from '@/shared/ui/card'
import { Field } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { Skeleton } from '@/shared/ui/skeleton'
import { Textarea } from '@/shared/ui/textarea'

export function ProfileMePage() {
  const queryKey = apiQueryKey(endpoints.auth.me)
  const q = useApiQuery(endpoints.auth.me)

  return (
    <PageQueryGuard
      query={q}
      queryKey={queryKey}
      loading={
        <div role="status" className="text-muted text-ui p-6">
          Загрузка…
        </div>
      }
    >
      {(data) => (
        <>
          <div className="space-y-2 p-2">
            <p className="wrap-anywhere">{data.name}</p>
            <div className="flex flex-wrap gap-2">
              <Button variant={'primary'}>Primary</Button>
              <Button variant={'secondary'}>Secondary</Button>
              <Button variant={'ghost'}>Ghost</Button>
              <Button variant={'danger'}>Danger</Button>
            </div>

            <Field label={'some'}>
              <Input uiSize={'lg'} />
            </Field>
            <Field label={'О себе'} hint={'Пара предложений'}>
              <Textarea />
            </Field>

            <Button isLoading={true}>Сохранение…</Button>
          </div>

          <Card className="max-w-md">
            <CardHeader>
              <Skeleton className="h-4 w-80 max-w-full" />
              <Skeleton className="mt-2 h-6 w-40 max-w-full" />
            </CardHeader>
            <CardContent className="space-y-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
            </CardContent>
          </Card>
        </>
      )}
    </PageQueryGuard>
  )
}
