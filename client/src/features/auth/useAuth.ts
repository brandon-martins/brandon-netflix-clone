import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { continueAsGuest, getMe, login, logout, register } from '../../api/auth';
import type { User } from '../../api/types';
import { useToast } from '../../components/Toast';

const ME_KEY = ['me'] as const;

/** Who is signed in. `user` is null when signed out, and `isLoading` is true until we know. */
export function useAuth() {
  const query = useQuery({
    queryKey: ME_KEY,
    queryFn: ({ signal }) => getMe(signal),
    staleTime: 5 * 60_000,
    retry: false,
  });
  return { user: query.data ?? null, isLoading: query.isPending };
}

/** After any sign-in, remember the user and drop anything cached for the previous session. */
function useSignedIn() {
  const queryClient = useQueryClient();
  return (user: User) => {
    queryClient.setQueryData(ME_KEY, user);
    void queryClient.invalidateQueries({ queryKey: ['my-list'] });
  };
}

/** Sign in with email and password. */
export function useLogin() {
  const signedIn = useSignedIn();
  return useMutation({ mutationFn: login, onSuccess: signedIn });
}

/** Create an account and sign in. */
export function useRegister() {
  const signedIn = useSignedIn();
  return useMutation({ mutationFn: register, onSuccess: signedIn });
}

/** Sign in as a new temporary guest and say how long the account lasts. */
export function useGuestLogin() {
  const signedIn = useSignedIn();
  const toast = useToast();
  return useMutation({
    mutationFn: continueAsGuest,
    onSuccess: (user) => {
      signedIn(user);
      toast('Signed in as a guest. This temporary account expires in 7 days.');
    },
  });
}

/** Sign out, and forget the previous user's saved titles. */
export function useLogout() {
  const queryClient = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: logout,
    onSuccess: () => {
      queryClient.setQueryData(ME_KEY, null);
      queryClient.removeQueries({ queryKey: ['my-list'] });
      toast('Signed out.');
    },
  });
}
