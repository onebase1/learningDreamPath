// path: app/(dashboard)/(routes)/interview/_components/addNewInterviewCard.tsx
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Loader2, PlusCircle } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import toast from 'react-hot-toast';

interface AddNewInterviewCardProps {}

const AddNewInterviewCard: React.FC<AddNewInterviewCardProps> = () => {
  const [openDialog, setOpenDialog] = useState(false);
  const [jobPosition, setJobPosition] = useState('');
  const [jobDesc, setJobDesc] = useState('');
  const [jobExperience, setJobExperience] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!jobPosition || !jobDesc || !jobExperience) {
      toast.error("All fields are required");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch('/api/interview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jobPosition,
          jobDesc,
          jobExperience: Number.parseInt(jobExperience, 10),
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to generate interview questions');
      }

      toast.success('Mock interview created');
      setOpenDialog(false);
    } catch (error) {
      console.error("Error generating interview questions:", error);
      toast.error(error instanceof Error ? error.message : "Failed to generate interview questions");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-sky-500 rounded-lg shadow-md p-4 flex flex-col items-center justify-center">
      <div className="p-10">
        <Button
          variant="default"
          className="flex items-center hover:bg-sky-600"
          onClick={() => setOpenDialog(true)}
        >
          <PlusCircle className="h-4 w-4 mr-2" />
          Add New Interview
        </Button>
      </div>

      <Dialog open={openDialog} onOpenChange={setOpenDialog}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Tell us more about the job you are interviewing</DialogTitle>
            <DialogDescription>
              Add details about the job position, your skills, and years of experience.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={onSubmit}>
            <div>
              <div className="mt-5 my-4">
                <label>Job Role</label>
                <Input
                  placeholder="e.g Midwifery Nurse"
                  required
                  onChange={(e) => setJobPosition(e.target.value)}
                />
              </div>
              <div className="my-4">
                <label>Job Description</label>
                <Textarea
                  placeholder="e.g. Maternity ward supervisor"
                  required
                  onChange={(e) => setJobDesc(e.target.value)}
                />
              </div>
              <div className="my-4">
                <label>Years of experience</label>
                <Input
                  placeholder="e.g. 10"
                  type="number"
                  required
                  onChange={(e) => setJobExperience(e.target.value)}
                />
              </div>
            </div>
            <div className="flex gap-5 justify-between">
              <Button type="button" variant="ghost" onClick={() => setOpenDialog(false)}>Cancel</Button>
              <Button variant="default" type="submit" disabled={loading}>
                {loading ?
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Generating...
                  </>
                  : 'Start Interview'
                }
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AddNewInterviewCard;
