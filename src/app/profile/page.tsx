
'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Edit, User, Mail, Shield, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { LoaderCircle } from 'lucide-react';

// This is mock data. In a real application, you'd fetch this from your backend.
const userData = {
  name: 'Alex Doe',
  email: 'alex.doe@example.com',
  avatarUrl: 'https://picsum.photos/200',
};

export default function ProfilePage() {
  const router = useRouter();
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    // This is a simple mock auth check. In a real app, you'd verify a token.
    const loggedIn = localStorage.getItem('isLoggedIn') === 'true';
    if (!loggedIn) {
      router.push('/');
    } else {
      setIsAuthenticated(true);
    }
  }, [router]);

  if (!isAuthenticated) {
    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-background">
            <LoaderCircle className="h-12 w-12 animate-spin text-primary" />
        </div>
    );
  }


  return (
    <div className="min-h-screen bg-muted/20">
      <div className="container mx-auto max-w-4xl py-16 px-4">
      <div className="mb-8">
        <Button asChild variant="outline">
            <Link href="/dashboard">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Dashboard
            </Link>
        </Button>
      </div>
        <Card className="overflow-hidden shadow-2xl border">
          <CardHeader className="bg-muted/30 p-8">
            <div className="flex items-center gap-6">
              <Avatar className="h-24 w-24 border-4 border-background shadow-lg">
                <AvatarImage src={userData.avatarUrl} alt={userData.name} data-ai-hint="profile avatar" />
                <AvatarFallback>{userData.name.charAt(0)}</AvatarFallback>
              </Avatar>
              <div>
                <CardTitle className="text-4xl font-bold font-headline">{userData.name}</CardTitle>
                <CardDescription className="text-lg text-muted-foreground">{userData.email}</CardDescription>
              </div>
              <Button variant="outline" size="icon" className="ml-auto">
                <Edit className="h-5 w-5" />
                <span className="sr-only">Edit Profile</span>
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-8">
            <div className="grid gap-8">
              <div>
                <h3 className="text-xl font-semibold mb-4 font-headline">Account Information</h3>
                <Separator />
                <div className="mt-4 space-y-4 text-muted-foreground">
                  <div className="flex items-center gap-3">
                    <User className="h-5 w-5 text-primary" />
                    <span>{userData.name}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <Mail className="h-5 w-5 text-primary" />
                    <span>{userData.email}</span>
                  </div>
                </div>
              </div>
              <div>
                <h3 className="text-xl font-semibold mb-4 font-headline">Security</h3>
                <Separator />
                <div className="mt-4 space-y-4">
                   <Button variant="outline">Change Password</Button>
                   <div className="flex items-center gap-3 text-sm text-muted-foreground">
                      <Shield className="h-5 w-5 text-green-500"/>
                      <span>Your account is secure.</span>
                  </div>
                </div>
              </div>
               <div>
                <h3 className="text-xl font-semibold mb-4 font-headline">My Eco-Stats</h3>
                <Separator />
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
                  <Card>
                      <CardHeader>
                          <CardTitle className="text-4xl font-bold text-primary">1,204</CardTitle>
                          <CardDescription>kg CO₂ Saved</CardDescription>
                      </CardHeader>
                  </Card>
                   <Card>
                      <CardHeader>
                          <CardTitle className="text-4xl font-bold text-primary">82</CardTitle>
                          <CardDescription>Green Trips</CardDescription>
                      </CardHeader>
                  </Card>
                   <Card>
                      <CardHeader>
                          <CardTitle className="text-4xl font-bold text-primary">Top 15%</CardTitle>
                          <CardDescription>Eco-Warrior Rank</CardDescription>
                      </CardHeader>
                  </Card>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
