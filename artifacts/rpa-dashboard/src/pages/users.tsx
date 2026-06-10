import React, { useState } from "react";
import { Link } from "wouter";
import { useListUsers, getListUsersQueryKey, useDeleteUser } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { UserPlus, UserMinus, Search, Mail, Briefcase } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { format } from "date-fns";

export function UsersList() {
  const queryClient = useQueryClient();
  const { data: users, isLoading } = useListUsers({
    query: { queryKey: getListUsersQueryKey() }
  });
  
  const deleteUser = useDeleteUser();
  const [userToOffboard, setUserToOffboard] = useState<number | null>(null);

  const handleOffboard = () => {
    if (!userToOffboard) return;
    deleteUser.mutate(
      { id: userToOffboard },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListUsersQueryKey() });
          setUserToOffboard(null);
        }
      }
    );
  };

  if (isLoading) {
    return <div className="p-8 text-center text-muted-foreground font-mono">LOADING_DIRECTORY...</div>;
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">User Directory</h2>
          <p className="text-sm text-muted-foreground">Manage active personnel and initiate offboarding workflows.</p>
        </div>
      </div>

      <div className="bg-card border border-border rounded-lg overflow-hidden">
        <div className="p-4 border-b border-border flex items-center justify-between bg-muted/30">
          <div className="relative w-72">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input 
              type="text" 
              placeholder="Search users..." 
              className="w-full bg-background border border-border rounded-md pl-9 pr-4 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-primary"
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-muted-foreground uppercase bg-muted/50 border-b border-border font-mono">
              <tr>
                <th className="px-6 py-4 font-medium">User / Email</th>
                <th className="px-6 py-4 font-medium">Department / Role</th>
                <th className="px-6 py-4 font-medium">Status</th>
                <th className="px-6 py-4 font-medium">Last Updated</th>
                <th className="px-6 py-4 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users?.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-muted-foreground font-mono">
                    NO_RECORDS_FOUND
                  </td>
                </tr>
              ) : (
                users?.map((user) => (
                  <tr key={user.id} className="border-b border-border hover:bg-white/[0.02] transition-colors group">
                    <td className="px-6 py-4">
                      <div className="font-medium text-foreground">{user.firstName} {user.lastName}</div>
                      <div className="text-muted-foreground flex items-center gap-1 mt-1 text-xs">
                        <Mail className="w-3 h-3" /> {user.email}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-foreground">{user.department}</div>
                      <div className="text-muted-foreground flex items-center gap-1 mt-1 text-xs">
                        <Briefcase className="w-3 h-3" /> {user.role}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <StatusBadge status={user.status} type="user" />
                    </td>
                    <td className="px-6 py-4 text-muted-foreground font-mono text-xs">
                      {format(new Date(user.updatedAt), "yyyy-MM-dd HH:mm")}
                    </td>
                    <td className="px-6 py-4 text-right">
                      {user.status === "active" && (
                        <Button 
                          variant="outline" 
                          size="sm"
                          className="border-destructive/50 hover:bg-destructive/10 hover:text-destructive text-muted-foreground"
                          onClick={() => setUserToOffboard(user.id)}
                        >
                          <UserMinus className="w-4 h-4 mr-2" />
                          Offboard
                        </Button>
                      )}
                      {user.status === "pending" && (
                        <span className="text-xs text-amber-500 font-mono">AUTOMATION_RUNNING</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <AlertDialog open={!!userToOffboard} onOpenChange={(open) => !open && setUserToOffboard(null)}>
        <AlertDialogContent className="bg-card border-border">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-foreground">Initiate Offboarding Protocol?</AlertDialogTitle>
            <AlertDialogDescription className="text-muted-foreground">
              This action will queue an RPA task to revoke access across all connected platforms. This process cannot be interrupted once started.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-transparent text-foreground hover:bg-muted border-border">Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleOffboard}
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground"
            >
              Confirm Offboard
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
